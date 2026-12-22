"""Add doit_changer_mot_de_passe to utilisateurs

Revision ID: e9c4a1b72033
Revises: d7a9c3e51022
Create Date: 2026-12-16 18:35:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e9c4a1b72033'
down_revision: Union[str, Sequence[str], None] = 'd7a9c3e51022'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column(
        'utilisateurs',
        sa.Column(
            'doit_changer_mot_de_passe',
            sa.Boolean(),
            server_default=sa.false(),
            nullable=False,
        ),
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('utilisateurs', 'doit_changer_mot_de_passe')
