from ninja import NinjaAPI

from .auth import router as auth_router
from .backoffice import router as admin_router
from .kds import router as kds_router
from .konta import router as konta_router
from .ops import router as ops_router
from .public import router as public_router
from .volta import router as volta_router

# docs desligados: não mostramos o mapa da API ao público
api = NinjaAPI(docs_url=None, openapi_url=None)
api.add_router("/auth", auth_router)
api.add_router("/karta", public_router)
api.add_router("/kds", kds_router)
api.add_router("/admin", admin_router)
api.add_router("/konta", konta_router)
api.add_router("/volta", volta_router)
api.add_router("/ops", ops_router)
