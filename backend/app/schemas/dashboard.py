from decimal import Decimal

from pydantic import BaseModel

from app.schemas.expense import ExpenseOut
from app.schemas.partner import PartnerOut
from app.schemas.shopify_order import ShopifyOrderOut


class CategoryTotal(BaseModel):
    category: str
    total: Decimal


class DashboardSummary(BaseModel):
    partners: list[PartnerOut]
    total_expenses: Decimal
    total_sales_revenue: Decimal
    expenses_by_category: list[CategoryTotal]
    recent_expenses: list[ExpenseOut]
    recent_orders: list[ShopifyOrderOut]
    currency: str
