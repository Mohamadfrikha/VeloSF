"""Add UUID defaults and velo image URL

Revision ID: 6e723b445f18
Revises: c5966f24a1d2
Create Date: 2026-11-18 08:09:41.251898

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '6e723b445f18'
down_revision: Union[str, Sequence[str], None] = 'c5966f24a1d2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'velos',
        sa.Column('image_url', sa.String(length=500), nullable=True)
    )


def downgrade() -> None:
    op.drop_column('velos', 'image_url')
