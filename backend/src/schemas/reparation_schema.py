from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field
from src.models.reparation import StatutReparation


class ReparationCreate(BaseModel):
    description: str = Field(min_length=5, max_length=500)
    cout: float = Field(default=0.0, ge=0)
    reclamation_id: UUID
    technicien_id: UUID
    statut: StatutReparation = StatutReparation.EN_ATTENTE
    date_debut: datetime | None = None


class ReparationUpdate(BaseModel):
    description: str | None = Field(default=None, min_length=5, max_length=500)
    cout: float | None = Field(default=None, ge=0)
    statut: StatutReparation | None = None
    date_debut: datetime | None = None
    date_fin: datetime | None = None
    technicien_id: UUID | None = None


class ReparationRead(BaseModel):
    id: UUID
    description: str
    cout: float
    statut: StatutReparation
    date_debut: datetime | None = None
    date_fin: datetime | None = None
    reclamation_id: UUID
    technicien_id: UUID
    date_creation: datetime

    model_config = ConfigDict(from_attributes=True)
