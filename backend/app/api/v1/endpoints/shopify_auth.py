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
    consume_oauth_state,
    exchange_code_for_token,
    get_active_credential,
    register_oauth_state,
    save_credential,
    verify_hmac,
)

router = APIRouter()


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

    register_oauth_state(state, current_user.id)
    return RedirectResponse(install_url)


@router.get("/callback")
async def callback(request: Request, db: Session = Depends(get_db)):
    # No get_current_user here on purpose: Shopify's redirect can land on a
    # different host than the one the user is logged in on (e.g. an ngrok
    # tunnel used for BACKEND_PUBLIC_URL), so our session cookie won't be
    # present. HMAC + the one-time state token (tied back to the user who
    # started the install, via consume_oauth_state) are what authenticate
    # this request instead — the standard way OAuth callbacks are secured.
    params = dict(request.query_params)
    shop = params.get("shop")
    code = params.get("code")
    state = params.get("state")

    if not shop or not code or not state:
        raise HTTPException(status_code=400, detail="Missing shop/code/state in Shopify callback")
    if not verify_hmac(params):
        raise HTTPException(status_code=400, detail="Invalid HMAC signature on Shopify callback")

    state_valid, user_id = consume_oauth_state(state)
    if not state_valid:
        raise HTTPException(status_code=400, detail="Invalid or expired OAuth state — install session expired")

    try:
        token_data = await exchange_code_for_token(shop, code)
    except (ShopifyNotConfigured, InvalidShopDomain) as e:
        raise HTTPException(status_code=400, detail=str(e))

    save_credential(
        db,
        shop=shop,
        access_token=token_data["access_token"],
        scope=token_data.get("scope", ""),
        created_by=user_id,
    )
    db.commit()

    return RedirectResponse(f"{settings.FRONTEND_URL}/sales")
