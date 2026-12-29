
import os
from pathlib import Path

from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv


# =========================================================
# DIRECTÓRIOS E VARIÁVEIS DE AMBIENTE
# =========================================================

BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / ".env")


def env_list(name, default=""):
    return [
        value.strip()
        for value in os.getenv(name, default).split(",")
        if value.strip()
    ]


DEBUG = os.getenv("DJANGO_DEBUG", "0") == "1"

SECRET_KEY = os.getenv("DJANGO_SECRET_KEY", "")

if len(SECRET_KEY) < 40:
    raise ImproperlyConfigured(
        "Define DJANGO_SECRET_KEY com pelo menos 40 caracteres no .env"
    )


# =========================================================
# HOSTS E ADMINISTRAÇÃO
# =========================================================

ALLOWED_HOSTS = env_list(
    "DJANGO_ALLOWED_HOSTS",
    "localhost,127.0.0.1",
)

# Acesso pela rede local, apenas em desenvolvimento.
if DEBUG:
    ALLOWED_HOSTS = list(dict.fromkeys(
        ALLOWED_HOSTS + [
            "localhost",
            "127.0.0.1",
            "192.168.1.202",
        ]
    ))

ADMIN_PATH = os.getenv("DJANGO_ADMIN_PATH", "gestao/")


# =========================================================
# APLICAÇÕES
# =========================================================

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    "corsheaders",

    "karta",
]


# =========================================================
# MIDDLEWARE
# =========================================================

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",

    "corsheaders.middleware.CorsMiddleware",

    # Tem de vir antes do SessionMiddleware.
    "karta.middleware.AppSessionMiddleware",

    "django.contrib.sessions.middleware.SessionMiddleware",

    "django.middleware.common.CommonMiddleware",

    "django.middleware.csrf.CsrfViewMiddleware",

    "django.contrib.auth.middleware.AuthenticationMiddleware",

    "django.contrib.messages.middleware.MessageMiddleware",

    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]


# =========================================================
# CONFIGURAÇÃO PRINCIPAL
# =========================================================

ROOT_URLCONF = "core.urls"

WSGI_APPLICATION = "core.wsgi.application"


TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]


# =========================================================
# BASE DE DADOS
# =========================================================

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.mysql",

        "NAME": os.getenv("DB_NAME", "growy_db"),
        "USER": os.getenv("DB_USER", "growy"),
        "PASSWORD": os.getenv("DB_PASSWORD", ""),

        "HOST": os.getenv("DB_HOST", "127.0.0.1"),
        "PORT": os.getenv("DB_PORT", "3306"),

        "CONN_MAX_AGE": int(
            os.getenv("DB_CONN_MAX_AGE", "60")
        ),

        "CONN_HEALTH_CHECKS": True,

        "OPTIONS": {
            "charset": "utf8mb4",
            "init_command": "SET sql_mode='STRICT_TRANS_TABLES'",
        },
    }
}


# =========================================================
# AUTENTICAÇÃO E PALAVRAS-PASSE
# =========================================================

AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "UserAttributeSimilarityValidator"
        ),
    },
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "MinimumLengthValidator"
        ),
        "OPTIONS": {
            "min_length": 10,
        },
    },
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "CommonPasswordValidator"
        ),
    },
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "NumericPasswordValidator"
        ),
    },
]


# =========================================================
# IDIOMA E FUSO HORÁRIO
# =========================================================

LANGUAGE_CODE = "pt-pt"

TIME_ZONE = "Africa/Luanda"

USE_I18N = True

USE_TZ = True


# =========================================================
# FICHEIROS ESTÁTICOS E MEDIA
# =========================================================

STATIC_URL = "/static/"

STATIC_ROOT = BASE_DIR / "static"

MEDIA_URL = "/media/"

MEDIA_ROOT = BASE_DIR / "media"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"


# Limites de upload: 5 MB.

DATA_UPLOAD_MAX_MEMORY_SIZE = 5 * 1024 * 1024

FILE_UPLOAD_MAX_MEMORY_SIZE = 5 * 1024 * 1024

FILE_UPLOAD_PERMISSIONS = 0o644


# =========================================================
# EMAIL
# =========================================================

MAILERS = {
    "default": {
        "BACKEND": "django.core.mail.backends.console.EmailBackend",
    }
}


# =========================================================
# CORS E CSRF
# =========================================================

# Endereços autorizados para comunicar com a API.

CORS_ALLOWED_ORIGINS = env_list(
    "FRONTEND_ORIGINS",
    "https://app.growygrowth.com",
)

# Adicionar os endereços locais apenas em desenvolvimento.

if DEBUG:
    CORS_ALLOWED_ORIGINS = list(dict.fromkeys(
        CORS_ALLOWED_ORIGINS + [
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://192.168.1.202:3000",
        ]
    ))

CORS_ALLOW_CREDENTIALS = True


# Origens autorizadas a fazer pedidos protegidos por CSRF.

CSRF_TRUSTED_ORIGINS = list(dict.fromkeys(
    env_list("CSRF_TRUSTED_ORIGINS") + CORS_ALLOWED_ORIGINS
))


# =========================================================
# SESSÕES E COOKIES
# =========================================================

# Token CSRF armazenado na sessão Django.

CSRF_USE_SESSIONS = True

SESSION_COOKIE_HTTPONLY = True

# Lax funciona nos subdomínios da Growy,
# desde que utilizem HTTPS em produção.
SESSION_COOKIE_SAMESITE = "Lax"

CSRF_COOKIE_SAMESITE = "Lax"

CSRF_COOKIE_HTTPONLY = False

SESSION_COOKIE_AGE = 60 * 60 * 14


# No ambiente local não utilizar domínio partilhado.

if DEBUG:
    SESSION_COOKIE_DOMAIN = None
    CSRF_COOKIE_DOMAIN = None
else:
    COOKIE_DOMAIN = os.getenv("COOKIE_DOMAIN") or None

    SESSION_COOKIE_DOMAIN = COOKIE_DOMAIN
    CSRF_COOKIE_DOMAIN = COOKIE_DOMAIN


# HTTPS obrigatório apenas em produção.

SESSION_COOKIE_SECURE = not DEBUG

CSRF_COOKIE_SECURE = not DEBUG


# =========================================================
# DJANGO NINJA
# =========================================================

NINJA_NUM_PROXIES = int(
    os.getenv("NINJA_NUM_PROXIES", "0")
)


# =========================================================
# SEGURANÇA
# =========================================================

SECURE_CONTENT_TYPE_NOSNIFF = True

SECURE_REFERRER_POLICY = "same-origin"

SECURE_CROSS_ORIGIN_OPENER_POLICY = "same-origin"

X_FRAME_OPTIONS = "DENY"

SECURE_SSL_REDIRECT = not DEBUG


# Configurações adicionais apenas em produção.

if not DEBUG:

    SECURE_HSTS_SECONDS = 60 * 60 * 24 * 30

    SECURE_HSTS_INCLUDE_SUBDOMAINS = True

    SECURE_HSTS_PRELOAD = False

    SECURE_PROXY_SSL_HEADER = (
        "HTTP_X_FORWARDED_PROTO",
        "https",
    )


# =========================================================
# LOGGING
# =========================================================

LOGGING = {
    "version": 1,

    "disable_existing_loggers": False,

    "formatters": {
        "std": {
            "format": (
                "%(asctime)s %(levelname)s "
                "%(name)s %(message)s"
            ),
        },
    },

    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "std",
        },
    },

    "root": {
        "handlers": ["console"],
        "level": "INFO",
    },

    "loggers": {
        "django.request": {
            "handlers": ["console"],
            "level": "ERROR",
            "propagate": False,
        },
    },
}
