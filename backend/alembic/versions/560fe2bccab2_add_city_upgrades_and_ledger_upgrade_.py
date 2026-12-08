"""add city upgrades and ledger upgrade event

Revision ID: 560fe2bccab2
Revises: 9ba747cacb1b
Create Date: 2026-12-08 13:46:25.898434
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "560fe2bccab2"
down_revision: Union[str, Sequence[str], None] = "9ba747cacb1b"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "city_upgrades",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("wallet_id", sa.Integer(), nullable=False),
        sa.Column("purchase_id", sa.Integer(), nullable=False),
        sa.Column("transaction_id", sa.Uuid(), nullable=False),
        sa.Column("idempotency_key", sa.String(64), nullable=False),
        sa.Column("previous_level", sa.Integer(), nullable=False),
        sa.Column("new_level", sa.Integer(), nullable=False),
        sa.Column("amount_paid", sa.Numeric(12, 2), nullable=False),
        sa.Column(
            "upgraded_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "amount_paid > 0",
            name="ck_city_upgrade_positive_amount",
        ),
        sa.CheckConstraint(
            "new_level = previous_level + 1",
            name="ck_city_upgrade_level_progression",
        ),
        sa.CheckConstraint(
            "previous_level >= 1 AND previous_level <= 2",
            name="ck_city_upgrade_previous_level",
        ),
        sa.ForeignKeyConstraint(
            ["purchase_id"], ["city_purchases.id"]
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"]
        ),
        sa.ForeignKeyConstraint(
            ["wallet_id"], ["wallets.id"]
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "purchase_id",
            "new_level",
            name="uq_city_upgrade_purchase_level",
        ),
        sa.UniqueConstraint("transaction_id"),
        sa.UniqueConstraint(
            "user_id",
            "idempotency_key",
            name="uq_city_upgrade_user_idempotency",
        ),
    )

    op.drop_constraint(
        "ck_ledger_event_type",
        "ledger_entries",
        type_="check",
    )

    op.create_check_constraint(
        "ck_ledger_event_type",
        "ledger_entries",
        "event_type IN ('DEPOSIT', 'REWARD', 'PURCHASE', 'UPGRADE')",
    )


def downgrade() -> None:
    connection = op.get_bind()

    upgrade_count = connection.execute(
        sa.text(
            "SELECT COUNT(*) FROM ledger_entries "
            "WHERE event_type = 'UPGRADE'"
        )
    ).scalar_one()

    if upgrade_count > 0:
        raise RuntimeError(
            "Cannot downgrade while building upgrade "
            "transactions exist."
        )

    op.drop_constraint(
        "ck_ledger_event_type",
        "ledger_entries",
        type_="check",
    )

    op.create_check_constraint(
        "ck_ledger_event_type",
        "ledger_entries",
        "event_type IN ('DEPOSIT', 'REWARD', 'PURCHASE')",
    )

    op.drop_table("city_upgrades")