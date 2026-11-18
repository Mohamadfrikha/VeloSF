import uuid
from datetime import datetime, timezone
from decimal import Decimal
from enum import Enum

from sqlmodel import SQLModel, Field, text


class TypePaiement(str, Enum):
    FRAIS_LOCATION = "FRAIS_LOCATION"
    CAUTION = "CAUTION"


class StatutPaiement(str, Enum):
    EN_ATTENTE = "EN_ATTENTE"
    PAYE = "PAYE"
    REMBOURSE = "REMBOURSE"
    ECHEC = "ECHEC"


class Paiement(SQLModel, table=True):
    __tablename__ = "paiements"

    id: uuid.UUID = Field(
        default_factory=uuid.uuid4,
        primary_key=True,
        sa_column_kwargs={
            "server_default": text("gen_random_uuid()")
        }
    )

    montant: Decimal = Field(max_digits=10, decimal_places=3, gt=0)

    type_paiement: TypePaiement

    statut: StatutPaiement = Field(
        default=StatutPaiement.EN_ATTENTE
    )

    date_paiement: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    location_id: uuid.UUID = Field(
        foreign_key="locations.id"
    )