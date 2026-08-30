from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    ENVIRONMENT: str = "development"

    DATABASE_URL: str = "sqlite:////data/zarae.db"

    SECRET_KEY: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days — small internal tool, not a bank
    ALGORITHM: str = "HS256"

    COOKIE_NAME: str = "zarae_session"
    COOKIE_SECURE: bool = True
    COOKIE_DOMAIN: str | None = None

    CORS_ORIGINS: list[str] = ["http://localhost:3000"]

    CURRENCY: str = "PKR"

    SHOPIFY_STORE_DOMAIN: str | None = None  # e.g. zarae-store.myshopify.com
    SHOPIFY_ADMIN_TOKEN: str | None = None  # static custom-app token; used if no OAuth install exists
    SHOPIFY_API_VERSION: str = "2025-01"

    # OAuth install flow (for a public/partner app instead of a static custom-app token)
    SHOPIFY_CLIENT_ID: str | None = None
    SHOPIFY_CLIENT_SECRET: str | None = None
    SHOPIFY_SCOPES: str = "read_orders,read_products,read_customers"
    # Publicly reachable base URL Shopify redirects back to after install approval.
    BACKEND_PUBLIC_URL: str = "http://localhost:8000"
    # Where we bounce the browser after a successful install.
    FRONTEND_URL: str = "http://localhost:3000"

    SEED_HAMMAD_PASSWORD: str | None = None
    SEED_SUBHAN_PASSWORD: str | None = None
    SEED_MOEEZ_PASSWORD: str | None = None

    REDIS_URL: str = "redis://redis:6379/0"  # Celery broker for the hourly Shopify sync task


settings = Settings()
