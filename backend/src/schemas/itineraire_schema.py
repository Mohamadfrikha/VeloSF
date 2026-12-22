from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field
from src.models.etape_mission import TypeEtape


class EtapeItineraireBase(BaseModel):
    ordre: int = Field(gt=0)
    station_id: UUID
    type_etape: TypeEtape = TypeEtape.COLLECTE
    nombre_velos: int = Field(default=0, ge=0)
    description: str | None = Field(default=None, max_length=255)


class EtapeItineraireRead(EtapeItineraireBase):
    id: UUID
    itineraire_id: UUID

    model_config = ConfigDict(from_attributes=True)


class ItineraireCreate(BaseModel):
    nom: str = Field(min_length=2, max_length=100)
    description: str | None = Field(default=None, max_length=500)
    date_prevue: datetime
    responsable_id: UUID
    camion_id: UUID | None = None
    etapes: list[EtapeItineraireBase] | None = None


class ItineraireUpdate(BaseModel):
    nom: str | None = Field(default=None, min_length=2, max_length=100)
    description: str | None = Field(default=None, max_length=500)
    date_prevue: datetime | None = None
    responsable_id: UUID | None = None
    camion_id: UUID | None = None
    etapes: list[EtapeItineraireBase] | None = None


class ItineraireRead(BaseModel):
    id: UUID
    nom: str
    description: str | None = None
    date_prevue: datetime
    responsable_id: UUID
    camion_id: UUID | None = None
    date_creation: datetime
    etapes: list[EtapeItineraireRead] = []

    model_config = ConfigDict(from_attributes=True)
