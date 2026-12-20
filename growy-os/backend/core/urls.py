from django.contrib import admin
from django.urls import path
from karta.api import api

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', api.urls),
]

from django.conf import settings
from django.conf.urls.static import static

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
