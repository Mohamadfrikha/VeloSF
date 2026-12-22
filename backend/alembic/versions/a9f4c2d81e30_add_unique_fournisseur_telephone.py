"""Add unique constraint on fournisseur telephone

Revision ID: a9f4c2d81e30
Revises: 68d191a4e712
Create Date: 2026-12-16 13:50:00.000000

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = 'a9f4c2d81e30'
down_revision: Union[str, Sequence[str], None] = '68d191a4e712'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_unique_constraint(
        'uq_fournisseurs_telephone',
        'fournisseurs',
        ['telephone'],
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_constraint(
        'uq_fournisseurs_telephone',
        'fournisseurs',
        type_='unique',
    )
