"""enforce valid user roles

Revision ID: c9e0dfc15058
Revises: 560fe2bccab2
Create Date: 2026-12-11 19:10:58.518624

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c9e0dfc15058'
down_revision: Union[str, Sequence[str], None] = '560fe2bccab2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None



def upgrade() -> None:
    op.create_check_constraint(
        "ck_user_valid_role",
        "users",
        "role IN ('ADMIN', 'USER')",
    )


def downgrade() -> None:
    op.drop_constraint(
        "ck_user_valid_role",
        "users",
        type_="check",
    )
