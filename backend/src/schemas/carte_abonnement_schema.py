from datetime import datetime
from uuid import UUID
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, EmailStr, Field
from src.models.carte_abonnement import TypeCarte, StatutCarte


class CarteAbonnementCreate(BaseModel):
    numero_carte: str | None = None
    type_carte: TypeCarte
    statut: StatutCarte = StatutCarte.ACTIVE
    date_debut: datetime | None = None
    date_fin: datetime | None = None
    utilisateur_id: UUID | None = None


class DemandeCarteTemporaire(BaseModel):
    nom_complet: str = Field(min_length=2, max_length=100)
    email: EmailStr
    telephone: str | None = None
    cin: str | None = None
    duree_heures: int = Field(default=24, gt=0, le=168)  # max 7 jours
    montant_frais: Decimal = Field(default=Decimal("5.000"), ge=0)
    montant_garantie: Decimal = Field(default=Decimal("20.000"), ge=0)


class CarteAbonnementUpdate(BaseModel):
    statut: StatutCarte | None = None
    date_fin: datetime | None = None


class CarteAbonnementRead(BaseModel):
    id: UUID
    numero_carte: str
    type_carte: TypeCarte
    statut: StatutCarte
    date_debut: datetime
    date_fin: datetime | None = None
    utilisateur_id: UUID | None = None
    date_creation: datetime

    model_config = ConfigDict(from_attributes=True)


class DemandeCarteTemporaireResponse(BaseModel):
    carte: CarteAbonnementRead
    frais_location: Decimal
    garantie_caution: Decimal
    total_paye: Decimal
    message: str
