from datetime import datetime
from decimal import Decimal

from sqlalchemy import DateTime, ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import BaseModel


class Expense(BaseModel):
    __tablename__ = "expenses"

    description: Mapped[str] = mapped_column(String(500), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=False)
    expense_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    notes: Mapped[str | None] = mapped_column(String(1000), nullable=True)

    # null == paid by the company (pooled funds), otherwise the partner who fronted it personally
    paid_by_partner_id: Mapped[str | None] = mapped_column(
        String(16), ForeignKey("partners.id"), nullable=True
    )
    paid_by_partner: Mapped["Partner"] = relationship(foreign_keys=[paid_by_partner_id])
