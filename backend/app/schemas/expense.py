from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class ExpenseCreate(BaseModel):
    description: str = Field(min_length=1, max_length=500)
    amount: Decimal = Field(gt=0)
    category: str = Field(min_length=1, max_length=100)
    expense_date: datetime
    notes: str | None = None
    paid_by_partner_id: str | None = None


class ExpenseUpdate(BaseModel):
    description: str | None = Field(default=None, min_length=1, max_length=500)
    amount: Decimal | None = Field(default=None, gt=0)
    category: str | None = Field(default=None, min_length=1, max_length=100)
    expense_date: datetime | None = None
    notes: str | None = None
    paid_by_partner_id: str | None = None


class ExpenseOut(BaseModel):
    id: str
    description: str
    amount: Decimal
    category: str
    expense_date: datetime
    notes: str | None
    paid_by_partner_id: str | None
    created_by: str | None
    created_by_name: str | None
    has_receipt: bool
    created_at: datetime

    model_config = {"from_attributes": True}
