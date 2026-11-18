
from datetime import datetime
from uuid import UUID
from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints


NumeroSerieType = Annotated[
    str,
    StringConstraints(
        min_length=3,
        max_length=50
    )
]


class VeloBase(BaseModel):
    numero_serie: NumeroSerieType
    couleur: str
    statut: str
    date_acquisition: datetime
    type_velo_id: UUID
    fournisseur_id: UUID | None = None
    station_id: UUID | None = None
    image_url: str | None = None


class VeloCreate(VeloBase):
    pass


class VeloUpdate(BaseModel):
    numero_serie: NumeroSerieType | None = None
    couleur: str | None = None
    statut: str | None = None
    date_acquisition: datetime | None = None
    type_velo_id: UUID | None = None
    fournisseur_id: UUID | None = None
    station_id: UUID | None = None
    image_url: str | None = None


class VeloRead(VeloBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    date_creation: datetime
    date_modification: datetime | None = None
