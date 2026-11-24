from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


class ReclamationCreate(BaseModel):
    diagnostic: str = Field(min_length=5, max_length=500)
    velo_id: UUID
    technicien_id: UUID


class ReclamationUpdate(BaseModel):
    diagnostic: str | None = Field(default=None, min_length=5, max_length=500)


class ReclamationRead(BaseModel):
    id: UUID
    diagnostic: str
    date_reclamation: datetime
    velo_id: UUID
    technicien_id: UUID

    model_config = ConfigDict(from_attributes=True)
