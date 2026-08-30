from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel

from app.models.ledger import LedgerEntryType


class LedgerEntryOut(BaseModel):
    id: str
    entry_type: LedgerEntryType
    amount: Decimal
    description: str | None
    expense_id: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class PartnerOut(BaseModel):
    id: str
    name: str
    email: str
    equity_percent: Decimal
    initial_investment: Decimal
    balance: Decimal

    model_config = {"from_attributes": True}


class PartnerDetailOut(PartnerOut):
    ledger_entries: list[LedgerEntryOut]
