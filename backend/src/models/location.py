import uuid
from datetime import datetime, timezone
from enum import Enum

from sqlmodel import SQLModel, Field, text


class StatutLocation(str, Enum):
    EN_COURS = "EN_COURS"
    TERMINEE = "TERMINEE"
    ANNULEE = "ANNULEE"


class Location(SQLModel, table=True):
    __tablename__ = "locations"

    id: uuid.UUID = Field(
        default_factory=uuid.uuid4,
        primary_key=True,
        sa_column_kwargs={
            "server_default": text("gen_random_uuid()")
        }
    )

    date_depart: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    date_retour: datetime | None = Field(default=None)

    statut: StatutLocation = Field(
        default=StatutLocation.EN_COURS
    )

    velo_id: uuid.UUID = Field(
        foreign_key="velos.id"
    )

    carte_id: uuid.UUID = Field(
        foreign_key="cartes_abonnement.id"
    )

    station_depart_id: uuid.UUID = Field(
        foreign_key="stations.id"
    )

    station_arrivee_id: uuid.UUID | None = Field(
        default=None,
        foreign_key="stations.id"
    )