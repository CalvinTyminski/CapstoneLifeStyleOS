
from datetime import datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Numeric,
    String,
    UniqueConstraint,
    Uuid,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class CityPurchase(Base):
    __tablename__ = "city_purchases"

    __table_args__ = (
        CheckConstraint(
            "amount_paid > 0",
            name="ck_city_purchase_positive_amount",
        ),
        CheckConstraint(
            "level >= 1 AND level <= 3",
            name="ck_city_purchase_valid_level",
        ),
        UniqueConstraint(
            "user_id",
            "idempotency_key",
            name="uq_city_purchase_user_idempotency",
        ),
        UniqueConstraint(
            "user_id",
            "building_id",
            name="uq_city_purchase_user_building",
        ),
    )
 
    id: Mapped[int] = mapped_column(primary_key=True)

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
    )

    wallet_id: Mapped[int] = mapped_column(
        ForeignKey("wallets.id"),
        nullable=False,
    )

    building_id: Mapped[int] = mapped_column(
        ForeignKey("city_buildings.id"),
        nullable=False,
    )

    transaction_id: Mapped[UUID] = mapped_column(
        Uuid,
        unique=True,
        nullable=False,
    )

    idempotency_key: Mapped[str] = mapped_column(
        String(64),
        nullable=False,
    )

    amount_paid: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False,
    )

    level: Mapped[int] = mapped_column(
        nullable=False,
        default=1,
        server_default="1",
    )

    purchased_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
