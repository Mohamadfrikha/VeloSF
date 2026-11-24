from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


class CamionCreate(BaseModel):
    immatriculation: str = Field(min_length=3, max_length=20)
    capacite: int = Field(gt=0)
    est_disponible: bool = True
    description: str | None = Field(default=None, max_length=255)


class CamionUpdate(BaseModel):
    immatriculation: str | None = Field(default=None, min_length=3, max_length=20)
    capacite: int | None = Field(default=None, gt=0)
    est_disponible: bool | None = None
    description: str | None = Field(default=None, max_length=255)


class CamionRead(BaseModel):
    id: UUID
    immatriculation: str
    capacite: int
    est_disponible: bool
    description: str | None = None
    date_creation: datetime

    model_config = ConfigDict(from_attributes=True)
