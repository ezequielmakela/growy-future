from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import path

from karta.api import api

urlpatterns = [
    path(settings.ADMIN_PATH, admin.site.urls),
    path("api/", api.urls),
]

# em produção os ficheiros de media são servidos pelo Nginx
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
