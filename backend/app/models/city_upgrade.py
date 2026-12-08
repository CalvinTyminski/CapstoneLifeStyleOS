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


class CityUpgrade(Base):
    __tablename__ = "city_upgrades"

    __table_args__ = (
        CheckConstraint(
            "amount_paid > 0",
            name="ck_city_upgrade_positive_amount",
        ),
        CheckConstraint(
            "previous_level >= 1 AND previous_level <= 2",
            name="ck_city_upgrade_previous_level",
        ),
        CheckConstraint(
            "new_level = previous_level + 1",
            name="ck_city_upgrade_level_progression",
        ),
        UniqueConstraint(
            "user_id",
            "idempotency_key",
            name="uq_city_upgrade_user_idempotency",
        ),
        UniqueConstraint(
            "purchase_id",
            "new_level",
            name="uq_city_upgrade_purchase_level",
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

    purchase_id: Mapped[int] = mapped_column(
        ForeignKey("city_purchases.id"),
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

    previous_level: Mapped[int] = mapped_column(
        nullable=False,
    )

    new_level: Mapped[int] = mapped_column(
        nullable=False,
    )

    amount_paid: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False,
    )

    upgraded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )