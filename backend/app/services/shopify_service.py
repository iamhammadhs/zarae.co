import hashlib
import hmac
import re
from datetime import datetime
from decimal import Decimal
from urllib.parse import urlencode

import httpx
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.shopify_credential import ShopifyCredential
from app.models.shopify_order import ShopifyOrder

MAX_PAGES = 20  # ~5000 orders per sync call — plenty for a periodic sync, avoids runaway loops

# Anchored, lowercase-only — this gets embedded in outbound URLs (including the
# token-exchange POST that carries the client secret), so a loose pattern here
# is an SSRF/secret-leak risk, not just a cosmetic validation.
SHOP_DOMAIN_RE = re.compile(r"^[a-z0-9][a-z0-9-]*\.myshopify\.com$")


class ShopifyNotConfigured(Exception):
    pass


class InvalidShopDomain(Exception):
    pass


def get_active_credential(db: Session) -> ShopifyCredential | None:
    return db.query(ShopifyCredential).filter(ShopifyCredential.is_deleted.is_(False)).first()


def _resolve_shop_and_token(db: Session) -> tuple[str, str]:
    """OAuth install (DB) takes priority over a static custom-app token in .env."""
    credential = get_active_credential(db)
    if credential:
        return credential.shop_domain, credential.access_token
    if settings.SHOPIFY_STORE_DOMAIN and settings.SHOPIFY_ADMIN_TOKEN:
        return settings.SHOPIFY_STORE_DOMAIN, settings.SHOPIFY_ADMIN_TOKEN
    raise ShopifyNotConfigured("No Shopify install found and SHOPIFY_STORE_DOMAIN / SHOPIFY_ADMIN_TOKEN not set")


def validate_shop_domain(shop: str) -> str:
    if not SHOP_DOMAIN_RE.match(shop):
        raise InvalidShopDomain(f"'{shop}' is not a valid *.myshopify.com domain")
    return shop


def build_install_url(shop: str, state: str) -> str:
    validate_shop_domain(shop)
    if not settings.SHOPIFY_CLIENT_ID:
        raise ShopifyNotConfigured("SHOPIFY_CLIENT_ID not set")

    redirect_uri = f"{settings.BACKEND_PUBLIC_URL}/api/v1/shopify/callback"
    params = {
        "client_id": settings.SHOPIFY_CLIENT_ID,
        "scope": settings.SHOPIFY_SCOPES,
        "redirect_uri": redirect_uri,
        "state": state,
    }
    return f"https://{shop}/admin/oauth/authorize?{urlencode(params)}"


def verify_hmac(params: dict[str, str]) -> bool:
    """Verifies Shopify's signature on install/callback query params.

    Per Shopify's docs: HMAC-SHA256 over all params except hmac/signature,
    sorted by key, joined as `key=value` pairs with `&`.
    """
    if not settings.SHOPIFY_CLIENT_SECRET:
        return False

    received = params.get("hmac", "")
    message = "&".join(f"{k}={v}" for k, v in sorted(params.items()) if k not in ("hmac", "signature"))
    computed = hmac.new(
        settings.SHOPIFY_CLIENT_SECRET.encode(), message.encode(), hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(computed, received)


async def exchange_code_for_token(shop: str, code: str) -> dict:
    validate_shop_domain(shop)
    if not settings.SHOPIFY_CLIENT_ID or not settings.SHOPIFY_CLIENT_SECRET:
        raise ShopifyNotConfigured("SHOPIFY_CLIENT_ID / SHOPIFY_CLIENT_SECRET not set")

    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            f"https://{shop}/admin/oauth/access_token",
            json={
                "client_id": settings.SHOPIFY_CLIENT_ID,
                "client_secret": settings.SHOPIFY_CLIENT_SECRET,
                "code": code,
            },
        )
        resp.raise_for_status()
        return resp.json()


def save_credential(db: Session, shop: str, access_token: str, scope: str, created_by: str | None) -> ShopifyCredential:
    existing = db.query(ShopifyCredential).filter(ShopifyCredential.shop_domain == shop).first()
    if existing:
        existing.access_token = access_token
        existing.scope = scope
        existing.is_deleted = False
        return existing

    credential = ShopifyCredential(shop_domain=shop, access_token=access_token, scope=scope, created_by=created_by)
    db.add(credential)
    return credential


async def sync_orders(db: Session) -> int:
    shop, token = _resolve_shop_and_token(db)

    base_url = f"https://{shop}/admin/api/{settings.SHOPIFY_API_VERSION}/orders.json"
    headers = {"X-Shopify-Access-Token": token}
    params = {"status": "any", "limit": 250}

    synced = 0
    url: str | None = base_url

    async with httpx.AsyncClient(timeout=30) as client:
        for _ in range(MAX_PAGES):
            if not url:
                break

            resp = await client.get(url, headers=headers, params=params if url == base_url else None)
            resp.raise_for_status()
            orders = resp.json().get("orders", [])

            for o in orders:
                _upsert_order(db, o)
                synced += 1

            db.commit()

            url = _next_page_url(resp.headers.get("Link"))

    return synced


def _upsert_order(db: Session, o: dict) -> None:
    shopify_id = str(o["id"])
    existing = db.query(ShopifyOrder).filter(ShopifyOrder.shopify_order_id == shopify_id).first()

    customer = o.get("customer") or {}
    customer_name = " ".join(filter(None, [customer.get("first_name"), customer.get("last_name")])) or None

    fields = dict(
        order_number=str(o.get("order_number") or o.get("name") or shopify_id),
        total_amount=Decimal(str(o.get("total_price") or "0")),
        currency=o.get("currency") or "PKR",
        financial_status=o.get("financial_status"),
        customer_name=customer_name,
        ordered_at=datetime.fromisoformat(o["created_at"]),
    )

    if existing:
        for k, v in fields.items():
            setattr(existing, k, v)
    else:
        db.add(ShopifyOrder(shopify_order_id=shopify_id, **fields))


def _next_page_url(link_header: str | None) -> str | None:
    if not link_header:
        return None
    for part in link_header.split(","):
        if 'rel="next"' in part:
            return part.split(";")[0].strip().strip("<>")
    return None
