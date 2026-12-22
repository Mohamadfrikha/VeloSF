
from pydantic import StringConstraints
from typing_extensions import Annotated
import uuid
from datetime import datetime, timezone

from sqlmodel import SQLModel, Field, text

TelephoneType = Annotated[
    str,
    StringConstraints(
        min_length=8,
        max_length=8,
        pattern=r"^[0-9]{8}$"
    )
]

class Fournisseur(SQLModel, table=True):
    __tablename__ = "fournisseurs"

    id: uuid.UUID = Field(
        default_factory=uuid.uuid4,
        primary_key=True,
        sa_column_kwargs={
            "server_default": text("gen_random_uuid()")
        }
    )

    nom: str = Field(
        min_length=2,
        max_length=100
    )

    email: str | None = Field(
        default=None,
        max_length=255,
        unique=True
    )

    telephone: TelephoneType | None = Field(default=None, unique=True)

    adresse: str = Field(
        min_length=5,
        max_length=255
    )

    matricule_fiscal: str | None = Field(
        default=None,
        max_length=50,
        unique=True
    )

    est_actif: bool = Field(default=True)

    date_creation: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    date_modification: datetime | None = Field(default=None)
