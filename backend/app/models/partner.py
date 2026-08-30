from decimal import Decimal

from sqlalchemy import Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import BaseModel


class Partner(BaseModel):
    __tablename__ = "partners"

    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    equity_percent: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    initial_investment: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)

    user: Mapped["User"] = relationship(back_populates="partner", foreign_keys="User.partner_id", uselist=False)
    ledger_entries: Mapped[list["LedgerEntry"]] = relationship(
        back_populates="partner", foreign_keys="LedgerEntry.partner_id"
    )
