import uuid
from sqlmodel import SQLModel, Field, text

from src.models.etape_mission import TypeEtape


class EtapeItineraire(SQLModel, table=True):
    __tablename__ = "etapes_itineraire"

    id: uuid.UUID = Field(
        default_factory=uuid.uuid4,
        primary_key=True,
        sa_column_kwargs={
            "server_default": text("gen_random_uuid()")
        },
    )

    ordre: int = Field(gt=0)

    type_etape: TypeEtape = Field(default=TypeEtape.COLLECTE)

    description: str | None = Field(default=None, max_length=255)

    nombre_velos: int = Field(default=0, ge=0)

    itineraire_id: uuid.UUID = Field(
        foreign_key="itineraires.id",
    )

    station_id: uuid.UUID = Field(
        foreign_key="stations.id",
    )
