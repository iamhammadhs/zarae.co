from decimal import Decimal

from sqlalchemy.orm import Session

from app.models.expense import Expense
from app.models.ledger import LedgerEntry, LedgerEntryType
from app.models.partner import Partner


def compute_balance(db: Session, partner_id: str) -> Decimal:
    entries = (
        db.query(LedgerEntry)
        .filter(LedgerEntry.partner_id == partner_id, LedgerEntry.is_deleted.is_(False))
        .all()
    )
    return sum((e.amount for e in entries), Decimal("0.00"))


def record_investment(db: Session, partner: Partner, created_by: str | None) -> LedgerEntry:
    entry = LedgerEntry(
        partner_id=partner.id,
        entry_type=LedgerEntryType.INITIAL_INVESTMENT,
        amount=-partner.initial_investment,
        description=f"Initial investment by {partner.name}",
        created_by=created_by,
    )
    db.add(entry)
    return entry


def record_expense_settlement(db: Session, expense: Expense, created_by: str | None) -> LedgerEntry | None:
    """If a partner paid an expense personally, it settles part of what's owed to them."""
    if not expense.paid_by_partner_id:
        return None

    entry = LedgerEntry(
        partner_id=expense.paid_by_partner_id,
        entry_type=LedgerEntryType.EXPENSE_SETTLEMENT,
        amount=expense.amount,
        description=f"Settled via expense: {expense.description}",
        expense_id=expense.id,
        created_by=created_by,
    )
    db.add(entry)
    return entry


def reverse_expense_settlement(db: Session, expense_id: str) -> None:
    """Soft-delete any ledger entries tied to a soft-deleted expense."""
    entries = db.query(LedgerEntry).filter(LedgerEntry.expense_id == expense_id).all()
    for entry in entries:
        entry.is_deleted = True
