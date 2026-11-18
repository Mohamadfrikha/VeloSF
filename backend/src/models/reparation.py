import uuid
from datetime import datetime, timezone
from enum import Enum

from sqlmodel import SQLModel, Field, text


class StatutReparation(str, Enum):
    EN_ATTENTE = "EN_ATTENTE"
    EN_COURS = "EN_COURS"
    TERMINEE = "TERMINEE"
    ANNULEE = "ANNULEE"


class Reparation(SQLModel, table=True):
    __tablename__ = "reparations"

    id: uuid.UUID = Field(
        default_factory=uuid.uuid4,
        primary_key=True,
        sa_column_kwargs={
            "server_default": text("gen_random_uuid()")
        }
    )

    description: str = Field(min_length=5, max_length=500)
    cout: float = Field(default=0, ge=0)

    statut: StatutReparation = Field(
        default=StatutReparation.EN_ATTENTE
    )

    date_debut: datetime | None = Field(default=None)
    date_fin: datetime | None = Field(default=None)

    reclamation_id: uuid.UUID = Field(
        foreign_key="reclamations.id"
    )

    technicien_id: uuid.UUID = Field(
        foreign_key="utilisateurs.id"
    )

    date_creation: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )