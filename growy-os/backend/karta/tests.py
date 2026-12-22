import io
import json

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import Client, TestCase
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
        for url in ["/api/admin/a/products", "/api/admin/a/dashboard", "/api/kds/a/orders", "/api/konta/a/profit"]:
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
        self.assertEqual(c.get("/api/konta/a/profit").status_code, 403)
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
        self.assertEqual(c.get("/api/konta/a/profit").json()["revenue"], 2000.0)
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
