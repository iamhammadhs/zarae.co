import enum
from decimal import Decimal

from sqlalchemy import Enum, ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import BaseModel


class LedgerEntryType(str, enum.Enum):
    INITIAL_INVESTMENT = "initial_investment"
    EXPENSE_SETTLEMENT = "expense_settlement"
    DISTRIBUTION = "distribution"
    ADJUSTMENT = "adjustment"


class LedgerEntry(BaseModel):
    """Append-only. A partner's balance is the sum of their non-deleted entries.

    Sign convention: amount is the delta applied to the partner's balance.
    Investment is recorded negative (business owes the partner). A settlement
    (partner personally paid a business expense) is recorded positive — it
    moves the balance back toward zero, i.e. less is owed to them.
    """

    __tablename__ = "ledger_entries"

    partner_id: Mapped[str] = mapped_column(String(16), ForeignKey("partners.id"), nullable=False)
    entry_type: Mapped[LedgerEntryType] = mapped_column(Enum(LedgerEntryType), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)

    expense_id: Mapped[str | None] = mapped_column(
        String(16), ForeignKey("expenses.id"), nullable=True
    )

    partner: Mapped["Partner"] = relationship(back_populates="ledger_entries", foreign_keys=[partner_id])
