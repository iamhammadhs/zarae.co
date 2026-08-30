import secrets

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.shopify_order import ShopifyStatus
from app.services.shopify_service import (
    InvalidShopDomain,
    ShopifyNotConfigured,
    build_install_url,
    exchange_code_for_token,
    get_active_credential,
    save_credential,
    verify_hmac,
)

router = APIRouter()

STATE_COOKIE = "shopify_oauth_state"


@router.get("/status", response_model=ShopifyStatus)
def status(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    credential = get_active_credential(db)
    return ShopifyStatus(
        connected=credential is not None,
        shop_domain=credential.shop_domain if credential else settings.SHOPIFY_STORE_DOMAIN,
        oauth_configured=bool(settings.SHOPIFY_CLIENT_ID and settings.SHOPIFY_CLIENT_SECRET),
    )


@router.get("/install")
def install(
    shop: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
):
    shop = shop or settings.SHOPIFY_STORE_DOMAIN
    if not shop:
        raise HTTPException(status_code=400, detail="No shop domain given and SHOPIFY_STORE_DOMAIN not set")

    state = secrets.token_urlsafe(24)
    try:
        install_url = build_install_url(shop, state)
    except (ShopifyNotConfigured, InvalidShopDomain) as e:
        raise HTTPException(status_code=400, detail=str(e))

    redirect = RedirectResponse(install_url)
    redirect.set_cookie(
        key=STATE_COOKIE,
        value=state,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite="lax",
        max_age=600,
        path="/api/v1/shopify",
    )
    return redirect


@router.get("/callback")
async def callback(
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    params = dict(request.query_params)
    shop = params.get("shop")
    code = params.get("code")
    state = params.get("state")
    cookie_state = request.cookies.get(STATE_COOKIE)

    if not shop or not code or not state:
        raise HTTPException(status_code=400, detail="Missing shop/code/state in Shopify callback")
    if not cookie_state or not secrets.compare_digest(state, cookie_state):
        raise HTTPException(status_code=400, detail="Invalid OAuth state — install session expired or mismatched")
    if not verify_hmac(params):
        raise HTTPException(status_code=400, detail="Invalid HMAC signature on Shopify callback")

    try:
        token_data = await exchange_code_for_token(shop, code)
    except (ShopifyNotConfigured, InvalidShopDomain) as e:
        raise HTTPException(status_code=400, detail=str(e))

    save_credential(
        db,
        shop=shop,
        access_token=token_data["access_token"],
        scope=token_data.get("scope", ""),
        created_by=current_user.id,
    )
    db.commit()

    redirect = RedirectResponse(f"{settings.FRONTEND_URL}/sales")
    redirect.delete_cookie(key=STATE_COOKIE, path="/api/v1/shopify")
    return redirect
