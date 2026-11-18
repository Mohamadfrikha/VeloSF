import uuid
from datetime import datetime, timezone
from enum import Enum

from sqlmodel import SQLModel, Field, text


class TypeCarte(str, Enum):
    ABONNEMENT = "ABONNEMENT"
    TEMPORAIRE = "TEMPORAIRE"


class StatutCarte(str, Enum):
    ACTIVE = "ACTIVE"
    EXPIREE = "EXPIREE"
    BLOQUEE = "BLOQUEE"
    RESTITUEE = "RESTITUEE"


class CarteAbonnement(SQLModel, table=True):
    __tablename__ = "cartes_abonnement"

    id: uuid.UUID = Field(
        default_factory=uuid.uuid4,
        primary_key=True,
        sa_column_kwargs={
            "server_default": text("gen_random_uuid()")
        }
    )

    numero_carte: str = Field(
        unique=True,
        index=True,
        min_length=5,
        max_length=50
    )

    type_carte: TypeCarte
    statut: StatutCarte = Field(default=StatutCarte.ACTIVE)

    date_debut: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    date_fin: datetime | None = Field(default=None)

    utilisateur_id: uuid.UUID | None = Field(
        default=None,
        foreign_key="utilisateurs.id"
    )

    date_creation: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )