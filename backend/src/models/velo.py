
import uuid
from datetime import datetime, timezone
from enum import Enum

from sqlmodel import SQLModel, Field, text

class StatutVelo(str, Enum):
    DISPONIBLE = "DISPONIBLE"
    LOUE = "LOUE"
    EN_PANNE = "EN_PANNE"
    EN_REPARATION = "EN_REPARATION"
    RETIRE = "RETIRE"


class Velo(SQLModel, table=True):
    __tablename__ = "velos"

    id: uuid.UUID = Field(
        default_factory=uuid.uuid4,
        primary_key=True,
        sa_column_kwargs={
            "server_default": text("gen_random_uuid()")
        }
    )

    numero_serie: str = Field(
        unique=True,
        index=True,
        min_length=3,
        max_length=100
    )

    couleur: str = Field(
        min_length=2,
        max_length=50
    )
    image_url: str | None = Field(
        default=None,
        max_length=500
    )

    statut: StatutVelo = Field(
        default=StatutVelo.DISPONIBLE
    )

    date_acquisition: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    type_velo_id: uuid.UUID = Field(
        foreign_key="types_velo.id"
    )

    fournisseur_id: uuid.UUID | None = Field(
        default=None,
        foreign_key="fournisseurs.id"
    )

    station_id: uuid.UUID | None = Field(
        default=None,
        foreign_key="stations.id"
    )

    date_creation: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    date_modification: datetime | None = Field(default=None)
