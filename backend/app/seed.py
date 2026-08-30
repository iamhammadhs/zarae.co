"""Seeds the 3 founding partners + their login users + initial (negative) ledger balances.

Idempotent — safe to run on every container start. Skips anything that already exists.
Run with: python -m app.seed
"""

import secrets
from decimal import Decimal

from app.core.config import settings
from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.partner import Partner
from app.models.user import User
from app.services.ledger_service import record_investment

PARTNERS = [
    {
        "name": "Muhammad Hammad",
        "email": "muhammad.hammad@zarae.co",
        "equity_percent": Decimal("40.00"),
        "initial_investment": Decimal("400000.00"),
        "password_env": "SEED_HAMMAD_PASSWORD",
    },
    {
        "name": "Subhan",
        "email": "subhan@zarae.co",
        "equity_percent": Decimal("40.00"),
        "initial_investment": Decimal("400000.00"),
        "password_env": "SEED_SUBHAN_PASSWORD",
    },
    {
        "name": "Moeez Rehan",
        "email": "moeez.rehan@zarae.co",
        "equity_percent": Decimal("20.00"),
        "initial_investment": Decimal("200000.00"),
        "password_env": "SEED_MOEEZ_PASSWORD",
    },
]


def run() -> None:
    db = SessionLocal()
    try:
        generated_passwords: dict[str, str] = {}

        for p in PARTNERS:
            partner = db.query(Partner).filter(Partner.email == p["email"]).first()
            is_new_partner = partner is None

            if is_new_partner:
                partner = Partner(
                    name=p["name"],
                    email=p["email"],
                    equity_percent=p["equity_percent"],
                    initial_investment=p["initial_investment"],
                )
                db.add(partner)
                db.flush()  # assign partner.id before user/ledger reference it

            user = db.query(User).filter(User.email == p["email"]).first()
            if user is None:
                password = getattr(settings, p["password_env"]) or secrets.token_urlsafe(12)
                if not getattr(settings, p["password_env"]):
                    generated_passwords[p["email"]] = password

                user = User(
                    email=p["email"],
                    full_name=p["name"],
                    hashed_password=hash_password(password),
                    partner_id=partner.id,
                )
                db.add(user)
                db.flush()
                partner.created_by = user.id

            if is_new_partner:
                record_investment(db, partner, created_by=user.id)

        db.commit()

        if generated_passwords:
            print("=" * 60)
            print("Generated login passwords (no SEED_*_PASSWORD env set).")
            print("Save these now — they are not printed again:")
            for email, pw in generated_passwords.items():
                print(f"  {email}: {pw}")
            print("=" * 60)
    finally:
        db.close()


if __name__ == "__main__":
    run()
