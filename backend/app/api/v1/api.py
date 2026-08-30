from fastapi import APIRouter

from app.api.v1.endpoints import auth, dashboard, expenses, partners, sales, settings, shopify_auth

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(partners.router, prefix="/partners", tags=["partners"])
api_router.include_router(expenses.router, prefix="/expenses", tags=["expenses"])
api_router.include_router(sales.router, prefix="/sales", tags=["sales"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["dashboard"])
api_router.include_router(shopify_auth.router, prefix="/shopify", tags=["shopify"])
api_router.include_router(settings.router, prefix="/settings", tags=["settings"])


@api_router.get("/health")
def health():
    return {"status": "ok"}
