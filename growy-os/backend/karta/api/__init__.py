from ninja import NinjaAPI
from . import auth, backoffice, kds, konta, ops, public, volta

api = NinjaAPI(title="Growy OS API", version="1.0")
api.add_router("/auth", auth.router)
api.add_router("/ops", ops.router)
api.add_router("/admin", backoffice.router)
api.add_router("/kds", kds.router)
api.add_router("/konta", konta.router)
api.add_router("/volta", volta.router)
api.add_router("/karta", public.router)
