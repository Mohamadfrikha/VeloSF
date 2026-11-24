from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.config.database import get_session
from src.schemas.utilisateur_schema import (
    UtilisateurCreate,
    UtilisateurUpdate,
    UtilisateurRead,
    TechnicienCreate,
    TechnicienUpdate,
    InscriptionCreate,
    InscriptionResponse
)
from src.controllers import utilisateur_controller
from src.core.auth import get_current_user, require_roles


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
