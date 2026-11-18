
from datetime import datetime
from uuid import UUID
from typing import Annotated

from pydantic import BaseModel, ConfigDict, EmailStr, StringConstraints


TelephoneType = Annotated[
    str,
    StringConstraints(
        min_length=8,
        max_length=8,
        pattern=r"^[0-9]{8}$"
    )
]


class FournisseurBase(BaseModel):
    nom: str
    email: EmailStr
    telephone: TelephoneType
    adresse: str


class FournisseurCreate(FournisseurBase):
    pass


class FournisseurUpdate(BaseModel):
    nom: str | None = None
    email: EmailStr | None = None
    telephone: TelephoneType | None = None
    adresse: str | None = None


class FournisseurRead(FournisseurBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    date_creation: datetime
    date_modification: datetime | None = None
