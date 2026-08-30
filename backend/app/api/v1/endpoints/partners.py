from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.partner import Partner
from app.models.user import User
from app.schemas.partner import PartnerDetailOut, PartnerOut
from app.services.ledger_service import compute_balance

router = APIRouter()


@router.get("", response_model=list[PartnerOut])
def list_partners(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    partners = db.query(Partner).filter(Partner.is_deleted.is_(False)).all()
    return [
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


@router.get("/{partner_id}", response_model=PartnerDetailOut)
def get_partner(partner_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    partner = db.query(Partner).filter(Partner.id == partner_id, Partner.is_deleted.is_(False)).first()
    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")

    entries = sorted(
        [e for e in partner.ledger_entries if not e.is_deleted],
        key=lambda e: e.created_at,
        reverse=True,
    )

    return PartnerDetailOut(
        id=partner.id,
        name=partner.name,
        email=partner.email,
        equity_percent=partner.equity_percent,
        initial_investment=partner.initial_investment,
        balance=compute_balance(db, partner.id),
        ledger_entries=entries,
    )
