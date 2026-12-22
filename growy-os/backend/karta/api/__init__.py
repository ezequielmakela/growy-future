from ninja import NinjaAPI

from . import auth, backoffice, kds, konta, public, volta

api = NinjaAPI()
api.add_router("/auth", auth.router)
api.add_router("/admin", backoffice.router)
api.add_router("/kds", kds.router)
api.add_router("/konta", konta.router)
api.add_router("/karta", public.router)
api.add_router("/volta", volta.router)
