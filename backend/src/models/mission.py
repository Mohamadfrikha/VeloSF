import uuid
from datetime import datetime, timezone
from enum import Enum

from sqlmodel import SQLModel, Field, text


class StatutMission(str, Enum):
    EN_ATTENTE = "EN_ATTENTE"
    EN_COURS = "EN_COURS"
    TERMINEE = "TERMINEE"
    ANNULEE = "ANNULEE"


class Mission(SQLModel, table=True):
    __tablename__ = "missions"

    id: uuid.UUID = Field(
        default_factory=uuid.uuid4,
        primary_key=True,
        sa_column_kwargs={
            "server_default": text("gen_random_uuid()")
        }
    )

    titre: str = Field(min_length=3, max_length=100)
    description: str | None = Field(default=None, max_length=500)

    statut: StatutMission = Field(
        default=StatutMission.EN_ATTENTE
    )

    date_debut: datetime | None = Field(default=None)
    date_fin: datetime | None = Field(default=None)

    technicien_id: uuid.UUID = Field(
        foreign_key="utilisateurs.id"
    )

    camion_id: uuid.UUID = Field(
        foreign_key="camions.id"
    )

    itineraire_id: uuid.UUID = Field(
        foreign_key="itineraires.id"
    )

    date_creation: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )