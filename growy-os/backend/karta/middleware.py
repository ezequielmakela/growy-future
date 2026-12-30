"""
O Growy Control e o restaurante têm sessões separadas no mesmo browser.
Os pedidos a /api/control/ usam o seu próprio cookie; entrar ou sair de um lado não mexe no outro.
"""

from django.conf import settings
from django.db import connection
from django.http import JsonResponse

CONTROL_PREFIX = "/api/control/"
CONTROL_COOKIE = "growy_control_session"


def health():
    """Diz o que está em baixo: se isto não responde, é o servidor; se responde 503, é a base de dados."""
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
    except Exception:
        return JsonResponse({"ok": False}, status=503)
    return JsonResponse({"ok": True})


class AppSessionMiddleware:
    """Tem de vir ANTES do SessionMiddleware do Django."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path_info.rstrip("/") == "/api/saude":
            return health()
        if not request.path_info.startswith(CONTROL_PREFIX):
            return self.get_response(request)

        default = settings.SESSION_COOKIE_NAME
        value = request.COOKIES.pop(default, None)  # a sessão do restaurante não conta aqui
        value = request.COOKIES.get(CONTROL_COOKIE)
        if value:
            request.COOKIES[default] = value

        response = self.get_response(request)

        if default in response.cookies:
            morsel = response.cookies.pop(default)
            response.cookies[CONTROL_COOKIE] = morsel.value
            for key, attr in morsel.items():
                if attr != "":
                    response.cookies[CONTROL_COOKIE][key] = attr
        return response
