from ninja import NinjaAPI

from . import auth, backoffice, control, kds, public

api = NinjaAPI(title="Growy OS API", version="1.0")
api.add_router("/auth", auth.router)
api.add_router("/control", control.router)
api.add_router("/admin", backoffice.router)
api.add_router("/kds", kds.router)
api.add_router("/karta", public.router)
