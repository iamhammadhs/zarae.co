from datetime import datetime
from decimal import Decimal

from sqlalchemy import DateTime, ForeignKey, LargeBinary, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import BaseModel


class Expense(BaseModel):
    __tablename__ = "expenses"

    description: Mapped[str] = mapped_column(String(500), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=False)
    expense_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    notes: Mapped[str | None] = mapped_column(String(1000), nullable=True)

    # One receipt image per expense, stored as raw bytes (not base64 — no
    # encoding overhead, and Postgres TOASTs/compresses bytea automatically).
    # Uploading again just overwrites these two columns; there's no gallery.
    receipt_image: Mapped[bytes | None] = mapped_column(LargeBinary, nullable=True)
    receipt_content_type: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # null == paid by the company (pooled funds), otherwise the partner who fronted it personally
    paid_by_partner_id: Mapped[str | None] = mapped_column(
        String(16), ForeignKey("partners.id"), nullable=True
    )
    paid_by_partner: Mapped["Partner"] = relationship(foreign_keys=[paid_by_partner_id])

    # `created_by` (the raw user id column) is inherited from BaseModel; this
    # relationship resolves it to the actual User for display purposes.
    creator: Mapped["User"] = relationship(foreign_keys="Expense.created_by")

    @property
    def created_by_name(self) -> str | None:
        return self.creator.full_name if self.creator else None

    @property
    def has_receipt(self) -> bool:
        return self.receipt_image is not None
