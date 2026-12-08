"""add city building levels

Revision ID: 60ae20771bee
Revises: f31aa7d689a3
Create Date: 2026-12-08 13:32:11.139571
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "60ae20771bee"
down_revision: Union[str, Sequence[str], None] = "f31aa7d689a3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "city_purchases",
        sa.Column(
            "level",
            sa.Integer(),
            server_default="1",
            nullable=False,
        ),
    )

    op.create_check_constraint(
        "ck_city_purchase_valid_level",
        "city_purchases",
        "level >= 1 AND level <= 3",
    )


def downgrade() -> None:
    op.drop_constraint(
        "ck_city_purchase_valid_level",
        "city_purchases",
        type_="check",
    )

    op.drop_column("city_purchases", "level")