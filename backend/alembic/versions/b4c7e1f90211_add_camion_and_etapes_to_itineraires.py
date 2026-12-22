"""Add camion_id and etapes_itineraire to itineraires

Revision ID: b4c7e1f90211
Revises: a9f4c2d81e30
Create Date: 2026-12-16 14:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = 'b4c7e1f90211'
down_revision: Union[str, Sequence[str], None] = 'a9f4c2d81e30'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column(
        'itineraires',
        sa.Column('camion_id', sa.Uuid(), nullable=True),
    )
    op.create_foreign_key(
        'fk_itineraires_camion_id',
        'itineraires',
        'camions',
        ['camion_id'],
        ['id'],
    )
    op.create_table(
        'etapes_itineraire',
        sa.Column('id', sa.Uuid(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('ordre', sa.Integer(), nullable=False),
        sa.Column(
            'type_etape',
            postgresql.ENUM('COLLECTE', 'DEPOT', 'REPARATION', name='typeetape', create_type=False),
            nullable=False,
        ),
        sa.Column('description', sa.String(length=255), nullable=True),
        sa.Column('nombre_velos', sa.Integer(), nullable=False),
        sa.Column('itineraire_id', sa.Uuid(), nullable=False),
        sa.Column('station_id', sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(['itineraire_id'], ['itineraires.id']),
        sa.ForeignKeyConstraint(['station_id'], ['stations.id']),
        sa.PrimaryKeyConstraint('id'),
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table('etapes_itineraire')
    op.drop_constraint('fk_itineraires_camion_id', 'itineraires', type_='foreignkey')
    op.drop_column('itineraires', 'camion_id')
