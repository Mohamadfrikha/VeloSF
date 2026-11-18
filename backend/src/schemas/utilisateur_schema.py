
from uuid import UUID
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr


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
    
    



