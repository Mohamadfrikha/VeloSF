from uuid import UUID
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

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
    doit_changer_mot_de_passe: bool = False
    date_creation: datetime
    date_modification: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class TechnicienCreate(BaseModel):
    nom_complet: str = Field(min_length=3, max_length=100)
    email: EmailStr
    telephone: str | None = Field(default=None, min_length=8, max_length=8)
    cin: str | None = Field(default=None, min_length=8, max_length=8)
    password: str | None = Field(default=None, min_length=8, max_length=128)


class TechnicienUpdate(BaseModel):
    nom_complet: str | None = Field(default=None, min_length=3, max_length=100)
    email: EmailStr | None = None
    telephone: str | None = Field(default=None, min_length=8, max_length=8)
    cin: str | None = Field(default=None, min_length=8, max_length=8)
    est_actif: bool | None = None


class ChangePasswordRequest(BaseModel):
    ancien_mot_de_passe: str = Field(min_length=1, max_length=128)
    nouveau_mot_de_passe: str = Field(min_length=8, max_length=128)

    @field_validator("nouveau_mot_de_passe")
    @classmethod
    def new_password_policy(cls, value: str):
        if not any(c.isalpha() for c in value) or not any(c.isdigit() for c in value):
            raise ValueError(
                "Le mot de passe doit contenir au moins une lettre et un chiffre"
            )
        return value


class InscriptionCreate(BaseModel):
    nom_complet: str = Field(min_length=3, max_length=100)
    email: EmailStr
    telephone: str | None = Field(default=None, min_length=8, max_length=8)
    cin: str | None = Field(default=None, min_length=8, max_length=8)
    type_choisi: Literal["ABONNEMENT", "OCCASIONNEL"] = "ABONNEMENT"
    # Si fourni, un compte Keycloak est créé pour permettre la connexion.
    # (L'identifiant Keycloak n'est jamais accepté depuis le client.)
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


class MotDePasseOublie(BaseModel):
    email: EmailStr


class InscriptionResponse(BaseModel):
    utilisateur: UtilisateurRead
    carte: CarteAbonnementRead | None = None
    message: str
