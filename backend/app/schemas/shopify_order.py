from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel


class ShopifyOrderOut(BaseModel):
    id: str
    shopify_order_id: str
    order_number: str
    total_amount: Decimal
    currency: str
    financial_status: str | None
    customer_name: str | None
    ordered_at: datetime

    model_config = {"from_attributes": True}


class SyncResult(BaseModel):
    synced: int
    message: str


class ShopifyStatus(BaseModel):
    connected: bool
    shop_domain: str | None
    oauth_configured: bool
