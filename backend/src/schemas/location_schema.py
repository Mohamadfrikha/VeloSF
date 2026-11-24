from uuid import UUID
from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict
from src.models.location import StatutLocation


# Création d'une location
class LocationCreate(BaseModel):
    velo_id: UUID
    carte_id: UUID
    station_depart_id: UUID
    date_depart: datetime | None = None


# Modification d'une location
class LocationUpdate(BaseModel):
    date_depart: datetime | None = None
    date_retour: datetime | None = None
    statut: StatutLocation | None = None
    velo_id: UUID | None = None
    carte_id: UUID | None = None
    station_depart_id: UUID | None = None
    station_arrivee_id: UUID | None = None


# Retour d'un vélo
class LocationRetour(BaseModel):
    station_arrivee_id: UUID


# Lecture d'une location
class LocationRead(BaseModel):
    id: UUID
    date_depart: datetime
    date_retour: datetime | None = None
    statut: StatutLocation
    velo_id: UUID
    carte_id: UUID
    station_depart_id: UUID
    station_arrivee_id: UUID | None = None

    model_config = ConfigDict(from_attributes=True)


class LocationRetourResponse(BaseModel):
    location: LocationRead
    message: str
    garantie_remboursee: Decimal | None = None


class MouvementsStationSummary(BaseModel):
    station_id: UUID
    total_departs: int
    total_arrivees: int
    locations: list[LocationRead]
