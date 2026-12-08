"""merge city and admin migrations

Revision ID: f31aa7d689a3
Revises: c87d35c97777, f7fcaa1d0cfc
Create Date: 2026-12-07 23:37:02.234614

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f31aa7d689a3'
down_revision: Union[str, Sequence[str], None] = ('c87d35c97777', 'f7fcaa1d0cfc')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
