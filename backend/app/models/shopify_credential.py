from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import BaseModel


class ShopifyCredential(BaseModel):
    """One row per installed shop. Populated by the OAuth callback."""

    __tablename__ = "shopify_credentials"

    shop_domain: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    access_token: Mapped[str] = mapped_column(String(255), nullable=False)
    scope: Mapped[str] = mapped_column(String(500), nullable=False)
