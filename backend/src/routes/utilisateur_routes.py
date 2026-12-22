import logging
from uuid import UUID

import httpx

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.config.database import get_session
from src.schemas.utilisateur_schema import (
    UtilisateurCreate,
    UtilisateurUpdate,
    UtilisateurRead,
    TechnicienCreate,
    TechnicienUpdate,
    InscriptionCreate,
    InscriptionResponse,
    MotDePasseOublie,
    ChangePasswordRequest,
)
from src.controllers import utilisateur_controller
from src.core.auth import get_current_user, require_roles
from src.integrations.keycloak import keycloak_service

logger = logging.getLogger(__name__)


router = APIRouter(
    prefix="/api/utilisateurs",
    tags=["Utilisateurs"]
)


# Inscription publique (US9)
@router.post(
    "/inscription",
    response_model=InscriptionResponse,
    status_code=status.HTTP_201_CREATED
)
async def inscription(
    data: InscriptionCreate,
    session: AsyncSession = Depends(get_session)
):
    return await utilisateur_controller.inscrire_controller(data, session)


# Mot de passe oublié : Keycloak envoie l'email de réinitialisation.
# La réponse est identique que le compte existe ou non (pas d'énumération).
@router.post(
    "/mot-de-passe-oublie",
    status_code=status.HTTP_202_ACCEPTED
)
async def mot_de_passe_oublie(data: MotDePasseOublie):
    try:
        await keycloak_service.send_password_reset_email(str(data.email))
    except HTTPException as exc:
        if exc.status_code == 503:
            raise
        logger.error("Réinitialisation du mot de passe impossible : %s", exc.detail)
    except httpx.HTTPError as exc:
        logger.error("Serveur Keycloak injoignable : %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Service d'authentification indisponible, réessayez plus tard"
        )
    return {
        "message": "Si un compte correspond à cette adresse, un email de "
                   "réinitialisation vient d'être envoyé."
    }


# Consulter mon profil (US1, US2)
@router.get(
    "/me",
    response_model=UtilisateurRead
)
async def get_me(
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(get_current_user)
):
    return await utilisateur_controller.get_me_controller(current_user, session)


# Modifier mon profil (US2)
@router.put(
    "/me",
    response_model=UtilisateurRead
)
async def update_me(
    data: UtilisateurUpdate,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(get_current_user)
):
    return await utilisateur_controller.update_me_controller(
        current_user, data, session
    )


# Modifier mon mot de passe (obligatoire après première connexion d'un technicien)
@router.post(
    "/me/mot-de-passe",
    response_model=UtilisateurRead
)
async def change_my_password(
    data: ChangePasswordRequest,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(get_current_user)
):
    return await utilisateur_controller.change_my_password_controller(
        current_user, data, session
    )


# ==========================================
# GESTION DES TECHNICIENS
# ==========================================

# Ajouter un technicien
@router.post(
    "/techniciens",
    response_model=UtilisateurRead,
    status_code=status.HTTP_201_CREATED
)
async def create_technicien(
    data: TechnicienCreate,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await utilisateur_controller.create_technicien_controller(
        data, session
    )


# Récupérer tous les techniciens
@router.get(
    "/techniciens",
    response_model=list[UtilisateurRead]
)
async def get_all_techniciens(
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await utilisateur_controller.get_all_techniciens_controller(
        session
    )


# Récupérer un technicien
@router.get(
    "/techniciens/{obj_id}",
    response_model=UtilisateurRead
)
async def get_technicien(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await utilisateur_controller.get_technicien_controller(
        obj_id, session
    )


# Modifier un technicien
@router.put(
    "/techniciens/{obj_id}",
    response_model=UtilisateurRead
)
async def update_technicien(
    obj_id: UUID,
    data: TechnicienUpdate,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await utilisateur_controller.update_technicien_controller(
        obj_id, data, session
    )


# Désactiver un technicien
@router.delete(
    "/techniciens/{obj_id}",
    status_code=status.HTTP_200_OK
)
async def delete_technicien(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await utilisateur_controller.delete_technicien_controller(
        obj_id, session
    )


# ==========================================
# CRUD UTILISATEURS
# ==========================================

@router.post(
    "/",
    response_model=UtilisateurRead,
    status_code=status.HTTP_201_CREATED
)
async def create(
    data: UtilisateurCreate,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(require_roles("ADMIN"))
):
    return await utilisateur_controller.create_controller(data, session)


@router.get(
    "/",
    response_model=list[UtilisateurRead]
)
async def get_all(
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(require_roles("ADMIN", "RESPONSABLE"))
):
    return await utilisateur_controller.get_all_controller(session)


@router.get(
    "/{obj_id}",
    response_model=UtilisateurRead
)
async def get_one(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(require_roles("ADMIN", "RESPONSABLE"))
):
    return await utilisateur_controller.get_controller(
        obj_id, session
    )


@router.put(
    "/{obj_id}",
    response_model=UtilisateurRead
)
async def update(
    obj_id: UUID,
    data: UtilisateurUpdate,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(require_roles("ADMIN"))
):
    return await utilisateur_controller.update_controller(
        obj_id, data, session
    )


@router.delete(
    "/{obj_id}",
    status_code=status.HTTP_200_OK
)
async def delete(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(require_roles("ADMIN"))
):
    return await utilisateur_controller.delete_controller(
        obj_id, session
    )
