from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.expense import Expense
from app.models.partner import Partner
from app.models.shopify_order import ShopifyOrder
from app.models.user import User
from app.schemas.dashboard import CategoryTotal, DashboardSummary
from app.schemas.expense import ExpenseOut
from app.schemas.partner import PartnerOut
from app.schemas.shopify_order import ShopifyOrderOut
from app.services.ledger_service import compute_balance

router = APIRouter()


@router.get("/summary", response_model=DashboardSummary)
def summary(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    partners = db.query(Partner).filter(Partner.is_deleted.is_(False)).all()
    partner_out = [
        PartnerOut(
            id=p.id,
            name=p.name,
            email=p.email,
            equity_percent=p.equity_percent,
            initial_investment=p.initial_investment,
            balance=compute_balance(db, p.id),
        )
        for p in partners
    ]

    total_expenses = (
        db.query(func.coalesce(func.sum(Expense.amount), 0))
        .filter(Expense.is_deleted.is_(False))
        .scalar()
    ) or Decimal("0.00")

    total_sales_revenue = (
        db.query(func.coalesce(func.sum(ShopifyOrder.total_amount), 0))
        .filter(ShopifyOrder.is_deleted.is_(False))
        .scalar()
    ) or Decimal("0.00")

    category_rows = (
        db.query(Expense.category, func.sum(Expense.amount))
        .filter(Expense.is_deleted.is_(False))
        .group_by(Expense.category)
        .order_by(func.sum(Expense.amount).desc())
        .all()
    )

    recent_expenses = (
        db.query(Expense)
        .filter(Expense.is_deleted.is_(False))
        .order_by(Expense.expense_date.desc())
        .limit(10)
        .all()
    )

    recent_orders = (
        db.query(ShopifyOrder)
        .filter(ShopifyOrder.is_deleted.is_(False))
        .order_by(ShopifyOrder.ordered_at.desc())
        .limit(10)
        .all()
    )

    return DashboardSummary(
        partners=partner_out,
        total_expenses=total_expenses,
        total_sales_revenue=total_sales_revenue,
        expenses_by_category=[CategoryTotal(category=c, total=t) for c, t in category_rows],
        recent_expenses=[ExpenseOut.model_validate(e) for e in recent_expenses],
        recent_orders=[ShopifyOrderOut.model_validate(o) for o in recent_orders],
        currency=settings.CURRENCY,
    )
