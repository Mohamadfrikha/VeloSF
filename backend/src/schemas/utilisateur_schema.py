from uuid import UUID
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from src.schemas.carte_abonnement_schema import CarteAbonnementRead


class UtilisateurCreate(BaseModel):
    keycloak_id: str
    nom_complet: str
    email: EmailStr
    telephone: str | None = None
    cin: str | None = None


class UtilisateurUpdate(BaseModel):
    nom_complet: str | None = None
    email: EmailStr | None = None
    telephone: str | None = None
    cin: str | None = None
    est_actif: bool | None = None


class UtilisateurRead(BaseModel):
    id: UUID
    keycloak_id: str
    nom_complet: str
    email: EmailStr
    telephone: str | None = None
    cin: str | None = None
    est_actif: bool
    date_creation: datetime
    date_modification: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class TechnicienCreate(BaseModel):
    nom_complet: str
    email: EmailStr
    telephone: str | None = None
    cin: str | None = None
    password: str


class TechnicienUpdate(BaseModel):
    nom_complet: str | None = None
    email: EmailStr | None = None
    telephone: str | None = None
    cin: str | None = None
    est_actif: bool | None = None


class InscriptionCreate(BaseModel):
    nom_complet: str = Field(min_length=3, max_length=100)
    email: EmailStr
    telephone: str | None = Field(default=None, min_length=8, max_length=8)
    cin: str | None = Field(default=None, min_length=8, max_length=8)
    type_choisi: Literal["ABONNEMENT", "OCCASIONNEL"] = "ABONNEMENT"
    keycloak_id: str | None = None


class InscriptionResponse(BaseModel):
    utilisateur: UtilisateurRead
    carte: CarteAbonnementRead | None = None
    message: str
