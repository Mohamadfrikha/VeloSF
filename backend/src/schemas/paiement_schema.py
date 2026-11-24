from datetime import datetime
from decimal import Decimal
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field
from src.models.paiement import TypePaiement, StatutPaiement


class PaiementCreate(BaseModel):
    montant: Decimal = Field(gt=0)
    type_paiement: TypePaiement
    statut: StatutPaiement = StatutPaiement.PAYE
    location_id: UUID
    date_paiement: datetime | None = None


class PaiementUpdate(BaseModel):
    statut: StatutPaiement | None = None
    montant: Decimal | None = Field(default=None, gt=0)


class PaiementRead(BaseModel):
    id: UUID
    montant: Decimal
    type_paiement: TypePaiement
    statut: StatutPaiement
    date_paiement: datetime
    location_id: UUID

    model_config = ConfigDict(from_attributes=True)
