
from pydantic import BaseModel, Field, ConfigDict, model_validator
from uuid import UUID


class StationCreate(BaseModel):
    nom: str = Field(min_length=2, max_length=100)
    adresse: str = Field(min_length=3, max_length=255)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    capacite: int = Field(gt=0)
    est_active: bool = True


class StationUpdate(BaseModel):
    nom: str | None = Field(default=None, min_length=2, max_length=100)
    adresse: str | None = Field(default=None, min_length=3, max_length=255)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    capacite: int | None = Field(default=None, gt=0)
    est_active: bool | None = None

    @model_validator(mode="after")
    def reject_null_values(self):
        for field in self.model_fields_set:
            if getattr(self, field) is None:
                raise ValueError(f"{field} ne peut pas être null")
        return self


class StationRead(BaseModel):
    id: UUID
    nom: str
    adresse: str
    latitude: float
    longitude: float
    capacite: int
    est_active: bool

    model_config = ConfigDict(from_attributes=True)
