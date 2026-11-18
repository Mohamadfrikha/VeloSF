
from uuid import UUID
from pydantic import BaseModel, ConfigDict


class TypeVeloCreate(BaseModel):
    nom: str
    description: str | None = None


class TypeVeloUpdate(BaseModel):
    nom: str | None = None
    description: str | None = None


class TypeVeloRead(BaseModel):
    id: UUID
    nom: str
    description: str | None = None

    model_config = ConfigDict(from_attributes=True)
