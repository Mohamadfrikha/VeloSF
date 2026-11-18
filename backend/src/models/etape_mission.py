import uuid
from enum import Enum

from sqlmodel import SQLModel, Field, text


class TypeEtape(str, Enum):
    COLLECTE = "COLLECTE"
    DEPOT = "DEPOT"
    REPARATION = "REPARATION"


class EtapeMission(SQLModel, table=True):
    __tablename__ = "etapes_mission"

    id: uuid.UUID = Field(
        default_factory=uuid.uuid4,
        primary_key=True,
        sa_column_kwargs={
            "server_default": text("gen_random_uuid()")
        }
    )

    ordre: int = Field(gt=0)

    type_etape: TypeEtape

    description: str | None = Field(default=None, max_length=255)

    nombre_velos: int = Field(default=0, ge=0)

    mission_id: uuid.UUID = Field(
        foreign_key="missions.id"
    )

    station_id: uuid.UUID = Field(
        foreign_key="stations.id"
    )