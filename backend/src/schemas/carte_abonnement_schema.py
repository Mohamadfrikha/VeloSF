from datetime import datetime
from uuid import UUID
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator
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
    # Si fourni, un compte Keycloak UTILISATEUR_OCCASIONNEL est créé (ou, pour
    # un compte existant, le mot de passe est vérifié) afin de pouvoir se connecter.
    password: str | None = Field(default=None, min_length=8, max_length=128)

    @field_validator("password")
    @classmethod
    def password_policy(cls, value: str | None):
        if value is None:
            return value
        if not any(c.isalpha() for c in value) or not any(c.isdigit() for c in value):
            raise ValueError(
                "Le mot de passe doit contenir au moins une lettre et un chiffre"
            )
        return value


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
    # Paiement en ligne (Stripe Checkout) : URL vers laquelle rediriger le client.
    checkout_url: str | None = None
