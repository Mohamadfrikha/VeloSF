import uuid
from datetime import datetime, timezone
from enum import Enum

from sqlmodel import SQLModel, Field, text


class StatutReclamation(str, Enum):
    A_ETUDIER = "A_ETUDIER"
    VALIDEE = "VALIDEE"
    REJETEE = "REJETEE"


class Reclamation(SQLModel, table=True):
    __tablename__ = "reclamations"

    id: uuid.UUID = Field(
        default_factory=uuid.uuid4,
        primary_key=True,
        sa_column_kwargs={
            "server_default": text("gen_random_uuid()")
        }
    )

    diagnostic: str = Field(min_length=5, max_length=500)

    statut: StatutReclamation = Field(default=StatutReclamation.A_ETUDIER)

    date_reclamation: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    velo_id: uuid.UUID = Field(
        foreign_key="velos.id"
    )

    technicien_id: uuid.UUID = Field(
        foreign_key="utilisateurs.id"
    )