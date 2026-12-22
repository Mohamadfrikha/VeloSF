from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.config.database import get_session
from src.controllers import reclamation_controller
from src.core.auth import get_current_db_user, get_current_user, is_staff, require_roles
from src.schemas.reclamation_schema import (
    ReclamationCreate,
    ReclamationUpdate,
    ReclamationRead
)
from src.services import reclamation_service, utilisateur_service

router = APIRouter(
    prefix="/api/reclamations",
    tags=["Réclamations"]
)


@router.post(
    "/",
    response_model=ReclamationRead,
    status_code=status.HTTP_201_CREATED
)
async def create(
    data: ReclamationCreate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("TECHNICIEN", "RESPONSABLE", "ADMIN", "ABONNE", "UTILISATEUR_OCCASIONNEL"))
):
    return await reclamation_controller.create_controller(data, session, user)


@router.get(
    "/mes-reclamations",
    response_model=list[ReclamationRead]
)
async def get_mes_reclamations(
    session: AsyncSession = Depends(get_session),
    db_user=Depends(get_current_db_user),
):
    return await reclamation_service.get_by_technicien(session, db_user.id)


@router.get(
    "/",
    response_model=list[ReclamationRead]
)
async def get_all(
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("TECHNICIEN", "RESPONSABLE", "ADMIN"))
):
    return await reclamation_controller.get_all_controller(session)


@router.get(
    "/{obj_id}",
    response_model=ReclamationRead
)
async def get_one(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user)
):
    obj = await reclamation_controller.get_controller(obj_id, session)
    if not is_staff(user):
        db_user = await utilisateur_service.get_by_keycloak_id(session, user.get("sub"))
        if db_user is None or obj.technicien_id != db_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Vous n'avez pas accès à cette réclamation"
            )
    return obj


@router.put(
    "/{obj_id}",
    response_model=ReclamationRead
)
async def update(
    obj_id: UUID,
    data: ReclamationUpdate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("TECHNICIEN", "RESPONSABLE", "ADMIN"))
):
    return await reclamation_controller.update_controller(obj_id, data, session, user)


@router.delete(
    "/{obj_id}",
    status_code=status.HTTP_200_OK
)
async def delete(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("TECHNICIEN", "RESPONSABLE", "ADMIN"))
):
    return await reclamation_controller.delete_controller(obj_id, session, user)
