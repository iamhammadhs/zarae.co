from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.shopify_order import ShopifyOrder
from app.models.user import User
from app.schemas.shopify_order import ShopifyOrderOut, SyncResult
from app.services.shopify_service import ShopifyNotConfigured, sync_orders

router = APIRouter()


@router.get("", response_model=list[ShopifyOrderOut])
def list_sales(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    limit: int = Query(default=100, le=500),
):
    return (
        db.query(ShopifyOrder)
        .filter(ShopifyOrder.is_deleted.is_(False))
        .order_by(ShopifyOrder.ordered_at.desc())
        .limit(limit)
        .all()
    )


@router.post("/sync", response_model=SyncResult)
async def trigger_sync(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    try:
        count = await sync_orders(db)
    except ShopifyNotConfigured:
        raise HTTPException(
            status_code=400,
            detail="Shopify isn't configured yet — set SHOPIFY_STORE_DOMAIN and SHOPIFY_ADMIN_TOKEN.",
        )
    return SyncResult(synced=count, message=f"Synced {count} orders")
