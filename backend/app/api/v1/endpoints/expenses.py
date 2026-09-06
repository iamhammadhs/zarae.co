from datetime import datetime

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.expense import Expense
from app.models.user import User
from app.schemas.expense import ExpenseCreate, ExpenseOut, ExpenseUpdate
from app.services.ledger_service import record_expense_settlement, reverse_expense_settlement

router = APIRouter()

ALLOWED_RECEIPT_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
MAX_RECEIPT_BYTES = 5 * 1024 * 1024  # 5MB


def _get_expense_or_404(db: Session, expense_id: str) -> Expense:
    expense = db.query(Expense).filter(Expense.id == expense_id, Expense.is_deleted.is_(False)).first()
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense


@router.get("", response_model=list[ExpenseOut])
def list_expenses(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    category: str | None = None,
    paid_by_partner_id: str | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    limit: int = Query(default=100, le=500),
):
    q = db.query(Expense).filter(Expense.is_deleted.is_(False))
    if category:
        q = q.filter(Expense.category == category)
    if paid_by_partner_id:
        q = q.filter(Expense.paid_by_partner_id == paid_by_partner_id)
    if date_from:
        q = q.filter(Expense.expense_date >= date_from)
    if date_to:
        q = q.filter(Expense.expense_date <= date_to)

    return q.order_by(Expense.expense_date.desc()).limit(limit).all()


@router.post("", response_model=ExpenseOut, status_code=201)
def create_expense(
    payload: ExpenseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    expense = Expense(**payload.model_dump(), created_by=current_user.id)
    db.add(expense)
    db.flush()  # assign expense.id before the ledger entry references it

    record_expense_settlement(db, expense, created_by=current_user.id)

    db.commit()
    db.refresh(expense)
    return expense


@router.patch("/{expense_id}", response_model=ExpenseOut)
def update_expense(
    expense_id: str,
    payload: ExpenseUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    expense = _get_expense_or_404(db, expense_id)

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(expense, field, value)
    db.flush()

    # Reconcile unconditionally (reverse then reapply) rather than trying to
    # detect which fields changed — simpler and correct whether it was the
    # amount, paid_by_partner_id, both, or neither that actually moved.
    reverse_expense_settlement(db, expense.id)
    record_expense_settlement(db, expense, created_by=current_user.id)

    db.commit()
    db.refresh(expense)
    return expense


@router.delete("/{expense_id}", status_code=204)
def delete_expense(
    expense_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    expense = _get_expense_or_404(db, expense_id)

    expense.is_deleted = True
    reverse_expense_settlement(db, expense.id)
    db.commit()


@router.post("/{expense_id}/receipt", response_model=ExpenseOut)
async def upload_receipt(
    expense_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Single-slot by design — uploading again just overwrites whatever was there."""
    expense = _get_expense_or_404(db, expense_id)

    if file.content_type not in ALLOWED_RECEIPT_TYPES:
        raise HTTPException(status_code=400, detail="Only JPEG, PNG, WEBP, or GIF images are allowed")

    content = await file.read()
    if len(content) > MAX_RECEIPT_BYTES:
        raise HTTPException(status_code=400, detail="Receipt image must be under 5MB")

    expense.receipt_image = content
    expense.receipt_content_type = file.content_type
    db.commit()
    db.refresh(expense)
    return expense


@router.get("/{expense_id}/receipt")
def get_receipt(
    expense_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    expense = _get_expense_or_404(db, expense_id)
    if not expense.receipt_image:
        raise HTTPException(status_code=404, detail="No receipt for this expense")

    return Response(content=expense.receipt_image, media_type=expense.receipt_content_type)


@router.delete("/{expense_id}/receipt", status_code=204)
def delete_receipt(
    expense_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    expense = _get_expense_or_404(db, expense_id)
    expense.receipt_image = None
    expense.receipt_content_type = None
    db.commit()
