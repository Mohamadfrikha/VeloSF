from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field
from src.models.mission import StatutMission
from src.models.etape_mission import TypeEtape


class EtapeMissionBase(BaseModel):
    ordre: int = Field(gt=0)
    type_etape: TypeEtape
    description: str | None = Field(default=None, max_length=255)
    nombre_velos: int = Field(default=0, ge=0)
    station_id: UUID


class EtapeMissionCreate(EtapeMissionBase):
    mission_id: UUID | None = None


class EtapeMissionRead(EtapeMissionBase):
    id: UUID
    mission_id: UUID

    model_config = ConfigDict(from_attributes=True)


class MissionCreate(BaseModel):
    titre: str = Field(min_length=3, max_length=100)
    description: str | None = Field(default=None, max_length=500)
    statut: StatutMission = StatutMission.EN_ATTENTE
    technicien_id: UUID
    camion_id: UUID | None = None
    itineraire_id: UUID
    date_debut: datetime | None = None
    date_fin: datetime | None = None
    etapes: list[EtapeMissionBase] | None = None


class MissionUpdate(BaseModel):
    titre: str | None = Field(default=None, min_length=3, max_length=100)
    description: str | None = Field(default=None, max_length=500)
    statut: StatutMission | None = None
    technicien_id: UUID | None = None
    camion_id: UUID | None = None
    itineraire_id: UUID | None = None
    date_debut: datetime | None = None
    date_fin: datetime | None = None


class MissionRead(BaseModel):
    id: UUID
    titre: str
    description: str | None = None
    statut: StatutMission
    date_debut: datetime | None = None
    date_fin: datetime | None = None
    technicien_id: UUID
    camion_id: UUID
    itineraire_id: UUID
    date_creation: datetime
    etapes: list[EtapeMissionRead] = []

    model_config = ConfigDict(from_attributes=True)
