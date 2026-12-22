"""Add statut to reclamations

Revision ID: d7a9c3e51022
Revises: b4c7e1f90211
Create Date: 2026-12-16 14:50:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = 'd7a9c3e51022'
down_revision: Union[str, Sequence[str], None] = 'b4c7e1f90211'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

statut_reclamation_enum = postgresql.ENUM(
    'A_ETUDIER',
    'VALIDEE',
    'REJETEE',
    name='statutreclamation',
)


def upgrade() -> None:
    """Upgrade schema."""
    statut_reclamation_enum.create(op.get_bind(), checkfirst=True)
    op.add_column(
        'reclamations',
        sa.Column(
            'statut',
            postgresql.ENUM('A_ETUDIER', 'VALIDEE', 'REJETEE', name='statutreclamation', create_type=False),
            server_default='A_ETUDIER',
            nullable=False,
        ),
    )
    op.execute(
        """
        UPDATE reclamations AS rec
        SET statut = 'REJETEE'
        WHERE EXISTS (
            SELECT 1 FROM reparations AS rep
            WHERE rep.reclamation_id = rec.id AND rep.statut = 'ANNULEE'
        )
        """
    )
    op.execute(
        """
        UPDATE reclamations AS rec
        SET statut = 'VALIDEE'
        WHERE EXISTS (
            SELECT 1 FROM reparations AS rep
            WHERE rep.reclamation_id = rec.id AND rep.statut <> 'ANNULEE'
        )
        """
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('reclamations', 'statut')
    statut_reclamation_enum.drop(op.get_bind(), checkfirst=True)
