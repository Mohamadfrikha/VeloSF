from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


class ItineraireCreate(BaseModel):
    nom: str = Field(min_length=2, max_length=100)
    description: str | None = Field(default=None, max_length=500)
    date_prevue: datetime
    responsable_id: UUID


class ItineraireUpdate(BaseModel):
    nom: str | None = Field(default=None, min_length=2, max_length=100)
    description: str | None = Field(default=None, max_length=500)
    date_prevue: datetime | None = None
    responsable_id: UUID | None = None


class ItineraireRead(BaseModel):
    id: UUID
    nom: str
    description: str | None = None
    date_prevue: datetime
    responsable_id: UUID
    date_creation: datetime

    model_config = ConfigDict(from_attributes=True)
