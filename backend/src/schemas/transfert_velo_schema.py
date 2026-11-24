from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict


class TransfertVeloCreate(BaseModel):
    velo_id: UUID
    station_depart_id: UUID
    station_arrivee_id: UUID
    mission_id: UUID
    date_transfert: datetime | None = None


class TransfertVeloRead(BaseModel):
    id: UUID
    date_transfert: datetime
    velo_id: UUID
    station_depart_id: UUID
    station_arrivee_id: UUID
    mission_id: UUID

    model_config = ConfigDict(from_attributes=True)
