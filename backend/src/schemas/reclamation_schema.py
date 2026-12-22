from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field

from src.models.reclamation import StatutReclamation


class ReclamationCreate(BaseModel):
    diagnostic: str = Field(min_length=5, max_length=500)
    velo_id: UUID
    technicien_id: UUID | None = None


class ReclamationUpdate(BaseModel):
    diagnostic: str | None = Field(default=None, min_length=5, max_length=500)
    statut: StatutReclamation | None = None


class ReclamationRead(BaseModel):
    id: UUID
    diagnostic: str
    statut: StatutReclamation
    date_reclamation: datetime
    velo_id: UUID
    technicien_id: UUID

    model_config = ConfigDict(from_attributes=True)
