import io
import json

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import Client, TestCase
from django.utils import timezone
from PIL import Image

from .models import Category, Customer, Membership, Order, Product, Restaurant


class SecurityTests(TestCase):
    def setUp(self):
        cache.clear()
        User = get_user_model()
        self.a = Restaurant.objects.create(name="A", slug="a")
        self.b = Restaurant.objects.create(name="B", slug="b")
        cat = Category.objects.create(restaurant=self.a, name="Burgers")
        self.p = Product.objects.create(restaurant=self.a, category=cat, name="Burger", price=1000, cost_price=400)
        for name, rest, role in [("dono_a", self.a, "owner"), ("coz_a", self.a, "kitchen"), ("dono_b", self.b, "owner")]:
            u = User.objects.create_user(name, password="Segredo-muito-longo-1")
            Membership.objects.create(user=u, restaurant=rest, role=role)

    def login(self, name):
        c = Client(enforce_csrf_checks=True)
        r = c.post("/api/auth/login", json.dumps({"username": name, "password": "Segredo-muito-longo-1"}), content_type="application/json")
        self.assertEqual(r.status_code, 200, r.content)
        c.token = r.json()["csrf"]
        return c

    def send(self, c, method, url, body=None):
        return getattr(c, method)(url, json.dumps(body or {}), content_type="application/json", HTTP_X_CSRFTOKEN=getattr(c, "token", ""))

    def order(self, qty=2, **extra):
        return self.send(Client(), "post", "/api/karta/a/order", {"table_number": "04", "items": [{"product_id": self.p.id, "quantity": qty}], **extra})

    def test_anonimo_nao_entra(self):
        for url in ["/api/admin/a/products", "/api/admin/a/dashboard", "/api/kds/a/orders", "/api/konta/a/summary", "/api/volta/a/customers"]:
            self.assertEqual(Client().get(url).status_code, 401, url)
        self.assertEqual(self.send(Client(), "delete", f"/api/admin/products/{self.p.id}").status_code, 401)

    def test_outro_restaurante_nao_mexe(self):
        c = self.login("dono_b")
        self.order()
        o = Order.objects.get()
        self.assertEqual(c.get("/api/admin/a/products").status_code, 404)
        self.assertEqual(self.send(c, "delete", f"/api/admin/products/{self.p.id}").status_code, 404)
        self.assertEqual(self.send(c, "patch", f"/api/kds/orders/{o.id}/payment", {"payment_status": "paid"}).status_code, 404)

    def test_cozinha_limitada(self):
        c = self.login("coz_a")
        self.assertEqual(c.get("/api/kds/a/orders").status_code, 200)
        self.assertEqual(c.get("/api/konta/a/summary").status_code, 403)
        self.order()
        self.assertEqual(self.send(c, "patch", f"/api/kds/orders/{Order.objects.get().id}/refund").status_code, 403)

    def test_csrf_obrigatorio(self):
        c = self.login("dono_a")
        c.token = ""
        self.assertEqual(self.send(c, "delete", f"/api/admin/products/{self.p.id}").status_code, 403)

    def test_pedido_invalido(self):
        for qty in [-3, 0, 999]:
            self.assertEqual(self.order(qty).status_code, 422)
        self.assertEqual(Order.objects.count(), 0)

    def test_pago_conta_uma_vez_e_apagar_mantem_historico(self):
        self.assertEqual(self.order(whatsapp="+244900111222", consent=True).status_code, 200)
        c = self.login("dono_a")
        oid = Order.objects.get().id
        url = f"/api/kds/orders/{oid}"
        for _ in range(2):
            self.send(c, "patch", url + "/payment", {"payment_status": "paid"})
        self.assertEqual(Customer.objects.get().total_visits, 1)
        self.assertEqual(self.send(c, "delete", f"/api/admin/products/{self.p.id}").status_code, 200)
        self.assertEqual(c.get("/api/konta/a/summary").json()["today"]["revenue"], 2000.0)
        self.assertEqual(c.get("/api/admin/a/dashboard").json()["revenue_today"], 2000.0)
        self.assertEqual(self.send(c, "patch", url + "/refund").status_code, 200)
        self.send(c, "patch", url + "/payment", {"payment_status": "paid"})
        self.assertEqual(Order.objects.get().payment_status, "refunded")

    def test_sem_consentimento_nao_guarda_numero(self):
        self.order(whatsapp="+244900111222")
        self.assertEqual(Customer.objects.count(), 0)

    def test_menu_publico_sem_custos(self):
        r = Client().get("/api/karta/a")
        self.assertEqual(r.status_code, 200)
        self.assertNotIn("cost", r.content.decode())

    def test_uploads(self):
        c = self.login("dono_a")
        def up(name, data):
            return c.post("/api/admin/a/upload-image", {"file": SimpleUploadedFile(name, data, content_type="image/png")}, HTTP_X_CSRFTOKEN=c.token)
        self.assertEqual(up("x.html", b"<script>alert(1)</script>").status_code, 400)
        buf = io.BytesIO(); Image.new("RGB", (4, 4)).save(buf, "PNG")
        r = up("foto.html", buf.getvalue())
        self.assertTrue(r.json()["url"].endswith(".png"), r.content)

    def test_limite_de_tentativas(self):
        codes = [self.send(Client(), "post", "/api/auth/login", {"username": "dono_a", "password": "x"}).status_code for _ in range(7)]
        self.assertEqual(codes[-1], 429, codes)

    def test_demo_isolada(self):
        call_command("seed_demo", verbosity=0, stdout=io.StringIO())
        call_command("seed_demo", stdout=io.StringIO())
        c = Client(enforce_csrf_checks=True)
        r = self.send(c, "post", "/api/auth/demo")
        self.assertEqual([x["slug"] for x in r.json()["restaurants"]], ["demo-growy"])
        self.assertEqual(c.get("/api/admin/a/products").status_code, 404)


class VoltaKontaTests(SecurityTests):
    """Herda o cenário; corre também os testes de segurança."""

    def paid_order(self, staff):
        r = self.order(whatsapp="+244900000111", consent=True, customer_name="Ana Silva")
        o = Order.objects.get(order_code=r.json()["order_code"])
        self.send(staff, "patch", f"/api/kds/orders/{o.id}/payment", {"payment_status": "paid"})
        return r.json()["card"], o

    def test_cartao_so_para_cliente_novo_e_sem_numero(self):
        c = self.login("dono_a")
        token, _ = self.paid_order(c)
        self.assertTrue(token)
        self.assertIsNone(self.paid_order(c)[0])  # repetir o número não revela o cartão
        card = Client().get(f"/api/volta/card/{token}").json()
        self.assertEqual((card["visits"], card["name"]), (1, "Ana"))  # 2 pedidos no dia = 1 visita
        self.assertNotIn("900000111", json.dumps(card))

    def test_premio_so_uma_vez_e_so_quando_ha_visitas(self):
        c = self.login("dono_a")
        self.paid_order(c)
        cust = Customer.objects.get()
        url = f"/api/volta/customers/{cust.id}/redeem"
        self.assertEqual(self.send(c, "post", url, {"kind": "monthly"}).status_code, 409)
        self.a.loyalty_goal = 1
        self.a.save()
        self.assertEqual(self.send(c, "post", url, {"kind": "monthly"}).status_code, 200)
        self.assertEqual(self.send(c, "post", url, {"kind": "monthly"}).status_code, 409)
        self.assertEqual(self.send(self.login("dono_b"), "post", url, {"kind": "monthly"}).status_code, 404)
        self.assertEqual(self.login("coz_a").get("/api/volta/a/customers").status_code, 403)

    def test_konta_faz_as_contas(self):
        c = self.login("dono_a")
        self.paid_order(c)
        today = timezone.localdate().isoformat()
        r = self.send(c, "post", "/api/konta/a/expenses", {"description": "Gás", "amount": 200, "date": today})
        self.assertEqual(r.status_code, 200, r.content)
        s = c.get("/api/konta/a/summary").json()
        for p in (s["today"], s["month"]):
            self.assertEqual((p["revenue"], p["cmv"], p["expenses"], p["profit"]), (2000, 800, 200, 1000))
        self.assertEqual(self.send(self.login("dono_b"), "delete", f"/api/konta/expenses/{r.json()['id']}").status_code, 404)


class OnboardingTests(SecurityTests):
    def growy(self):
        get_user_model().objects.create_superuser("growy", password="uma-senha-bem-longa-9")
        c = Client(enforce_csrf_checks=True)
        r = c.post("/api/auth/login", {"username": "growy", "password": "uma-senha-bem-longa-9"}, content_type="application/json")
        c.token = r.json()["csrf"]
        return c

    def redeem(self, code, username="dono_novo", password="Kz-segura-2026!"):
        return self.send(Client(), "post", "/api/auth/activation/redeem",
                         {"code": code, "username": username, "password": password})

    def test_dono_define_a_palavra_passe_uma_so_vez(self):
        g = self.growy()
        r = self.send(g, "post", "/api/ops/restaurants", {"name": "Casa Nova"}).json()
        self.assertEqual(self.redeem(r["code"], password="123").status_code, 400)
        self.assertEqual(self.redeem(r["code"], username="DONO_A").status_code, 400)
        ok = self.redeem(r["code"])
        self.assertEqual(ok.status_code, 200, ok.content)
        self.assertEqual(ok.json()["restaurants"][0]["role"], "owner")
        self.assertEqual(self.redeem(r["code"], username="outro").status_code, 404)

    def test_growy_e_gerente_nao_vem_o_lucro(self):
        g = self.growy()
        self.send(g, "post", "/api/ops/restaurants", {"name": "Casa Nova"})
        self.assertEqual(g.get("/api/konta/casa-nova/summary").status_code, 403)
        self.assertEqual(g.get("/api/admin/casa-nova/products").status_code, 200)
        self.assertEqual(self.login("dono_a").get("/api/konta/a/summary").status_code, 200)

    def test_so_a_growy_usa_o_painel(self):
        c = self.login("dono_a")
        self.assertEqual(c.get("/api/ops/restaurants").status_code, 404)
        self.assertEqual(self.send(c, "post", "/api/ops/restaurants", {"name": "X Y"}).status_code, 404)
        self.assertEqual(Client().get("/api/ops/restaurants").status_code, 401)

    def test_suspender_fecha_o_menu_e_o_painel(self):
        g = self.growy()
        self.assertEqual(self.send(g, "patch", f"/api/ops/restaurants/{self.a.id}", {"active": False}).status_code, 200)
        self.assertEqual(Client().get("/api/karta/a").status_code, 404)
        self.assertEqual(self.login("dono_a").get("/api/admin/a/products").status_code, 403)

    def test_link_novo_anula_o_anterior(self):
        g = self.growy()
        url = f"/api/ops/restaurants/{self.a.id}/link"
        first = self.send(g, "post", url).json()["code"]
        second = self.send(g, "post", url).json()["code"]
        self.assertEqual(self.redeem(first).status_code, 404)
        self.assertEqual(self.redeem(second).status_code, 200)


class RegisterTests(OnboardingTests):
    def register(self, username="novo_dono"):
        c = Client(enforce_csrf_checks=True)
        r = c.post("/api/auth/register", {"restaurant": "Sabor da Ana", "whatsapp": "+244 923 000 000",
                   "username": username, "password": "Kz-segura-2026!"}, content_type="application/json")
        c.token = r.json().get("csrf")
        return c, r

    def test_registo_fica_fechado_ate_a_growy_activar(self):
        c, r = self.register()
        self.assertEqual(r.status_code, 200, r.content)
        self.assertFalse(r.json()["restaurants"][0]["approved"])
        self.assertEqual(c.get("/api/konta/sabor-da-ana/summary").status_code, 403)
        self.assertEqual(Client().get("/api/karta/sabor-da-ana").status_code, 404)
        g = self.growy()
        rid = Restaurant.objects.get(slug="sabor-da-ana").id
        self.assertEqual(self.send(c, "post", f"/api/ops/restaurants/{rid}/approve").status_code, 404)
        self.assertEqual(self.send(g, "post", f"/api/ops/restaurants/{rid}/approve").status_code, 200)
        self.assertEqual(c.get("/api/konta/sabor-da-ana/summary").status_code, 200)
        self.assertEqual(Client().get("/api/karta/sabor-da-ana").status_code, 200)

    def test_recusar_apaga_o_registo_mas_nao_um_activo(self):
        self.register()
        g = self.growy()
        rid = Restaurant.objects.get(slug="sabor-da-ana").id
        self.assertEqual(self.send(g, "delete", f"/api/ops/restaurants/{rid}").status_code, 200)
        self.assertFalse(get_user_model().objects.filter(username="novo_dono").exists())
        self.assertEqual(self.send(g, "delete", f"/api/ops/restaurants/{self.a.id}").status_code, 409)

    def test_utilizador_repetido(self):
        self.assertEqual(self.register("dono_a")[1].status_code, 400)


class TeamTests(TestCase):
    PASSWORD = "Segredo-muito-longo-1"

    def setUp(self):
        cache.clear()
        User = get_user_model()
        self.a = Restaurant.objects.create(name="A", slug="a")
        self.b = Restaurant.objects.create(name="B", slug="b")
        self.growy = User.objects.create_superuser("growy", "g@x.ao", self.PASSWORD)
        Membership.objects.create(user=self.growy, restaurant=self.a, role="manager")
        for name, rest in [("dono_a", self.a), ("dono_b", self.b)]:
            u = User.objects.create_user(name, password=self.PASSWORD)
            Membership.objects.create(user=u, restaurant=rest, role="owner")

    def client_for(self, name, password=None):
        c = Client()
        r = c.post("/api/auth/login", json.dumps({"username": name, "password": password or self.PASSWORD}), content_type="application/json")
        self.assertEqual(r.status_code, 200, r.content)
        return c

    def post(self, c, url, body):
        return c.post(url, json.dumps(body), content_type="application/json")

    def add(self, c, name="gerente", role="manager"):
        return self.post(c, "/api/team/a", {"username": name, "password": self.PASSWORD, "role": role})

    def test_gerente_ve_tudo_menos_o_lucro_e_a_equipa(self):
        self.assertEqual(self.add(self.client_for("dono_a")).status_code, 200)
        g = self.client_for("gerente")
        for url in ["/api/admin/a/products", "/api/admin/a/setup", "/api/kds/a/orders", "/api/volta/a/customers"]:
            self.assertEqual(g.get(url).status_code, 200, url)
        self.assertEqual(g.get("/api/konta/a/summary").status_code, 403)
        self.assertEqual(g.get("/api/team/a").status_code, 403)
        self.assertEqual(self.add(g, "outro").status_code, 403)

    def test_so_o_dono_do_restaurante(self):
        self.add(self.client_for("dono_a"))
        m = Membership.objects.get(user__username="gerente")
        b = self.client_for("dono_b")
        self.assertEqual(b.get("/api/team/a").status_code, 404)
        self.assertEqual(b.delete(f"/api/team/member/{m.id}").status_code, 404)
        self.assertEqual(self.post(b, f"/api/team/member/{m.id}/password", {"password": self.PASSWORD}).status_code, 404)

    def test_nao_cria_dono_nem_toma_contas(self):
        a = self.client_for("dono_a")
        self.assertEqual(self.add(a, role="owner").status_code, 422)
        self.assertEqual(self.add(a, "dono_b").status_code, 400)
        own = Membership.objects.get(user__username="dono_a")
        staff = Membership.objects.get(user=self.growy)
        for m in (own, staff):
            self.assertEqual(a.delete(f"/api/team/member/{m.id}").status_code, 404)
        self.assertEqual(a.get("/api/team/a").json()["members"], [])

    def test_nova_palavra_passe_e_remover(self):
        a = self.client_for("dono_a")
        self.add(a, "cozinha", "kitchen")
        k = self.client_for("cozinha")
        m = Membership.objects.get(user__username="cozinha")
        self.assertEqual(self.post(a, f"/api/team/member/{m.id}/password", {"password": "Outra-chave-bem-longa-9"}).status_code, 200)
        self.assertEqual(k.get("/api/kds/a/orders").status_code, 401)
        k = self.client_for("cozinha", "Outra-chave-bem-longa-9")
        self.assertEqual(a.delete(f"/api/team/member/{m.id}").status_code, 200)
        self.assertEqual(k.get("/api/kds/a/orders").status_code, 401)
        self.assertFalse(get_user_model().objects.filter(username="cozinha").exists())

    def test_setup_e_comparacao(self):
        a = self.client_for("dono_a")
        self.assertEqual(a.get("/api/admin/a/setup").json()["dishes"], 0)
        s = a.get("/api/konta/a/summary").json()
        self.assertIn("previous", s)
        self.assertIn("yesterday", s)
