from typing import Annotated
import uuid
from datetime import datetime, timezone

from pydantic import StringConstraints
from sqlmodel import SQLModel, Field, text

TelephoneType = Annotated[
    str,
    StringConstraints(
        min_length=8,
        max_length=8,
        pattern=r"^[0-9]{8}$"
    )
]
CINType = Annotated[
    str,
    StringConstraints(
        min_length=8,
        max_length=8,
        pattern=r"^[0-9]{8}$"
    )
]

class Utilisateur(SQLModel, table=True):
    __tablename__ = "utilisateurs"

    id: uuid.UUID = Field(
        default_factory=uuid.uuid4,
        primary_key=True,
        sa_column_kwargs={
            "server_default": text("gen_random_uuid()")
        }
    )

    keycloak_id: str = Field(
        unique=True,
        index=True,
        nullable=False
    )

    nom_complet: str = Field(
        min_length=3,
        max_length=100
    )

    email: str = Field(
        unique=True,
        index=True,
        max_length=255
    )

    telephone: TelephoneType | None = Field(default=None)

    cin: CINType | None = Field(
        default=None,
        unique=True
    )

    est_actif: bool = Field(default=True)

    doit_changer_mot_de_passe: bool = Field(default=False)

    date_creation: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    date_modification: datetime | None = Field(default=None)
