from uuid import UUID
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.config.database import get_session
from src.controllers import mission_controller
from src.core.auth import require_roles
from src.schemas.mission_schema import (
    MissionCreate,
    MissionUpdate,
    MissionRead,
    EtapeMissionBase,
    EtapeMissionRead
)
from src.services import utilisateur_service

router = APIRouter(
    prefix="/api/missions",
    tags=["Missions"]
)


@router.post(
    "/",
    response_model=MissionRead,
    status_code=status.HTTP_201_CREATED
)
async def create(
    data: MissionCreate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await mission_controller.create_controller(data, session)


@router.get(
    "/mes-missions",
    response_model=list[MissionRead]
)
async def get_mes_missions(
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("TECHNICIEN", "RESPONSABLE", "ADMIN"))
):
    keycloak_id = user.get("sub")
    db_user = await utilisateur_service.get_by_keycloak_id(session, keycloak_id)
    technicien_id = db_user.id if db_user else None
    return await mission_controller.get_all_controller(session, technicien_id=technicien_id)


@router.get("", response_model=list[MissionRead], include_in_schema=False)
@router.get(
    "/",
    response_model=list[MissionRead]
)
async def get_all(
    technicien_id: UUID | None = Query(default=None),
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("TECHNICIEN", "RESPONSABLE", "ADMIN"))
):
    return await mission_controller.get_all_controller(session, technicien_id=technicien_id)


@router.get(
    "/{obj_id}",
    response_model=MissionRead
)
async def get_one(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("TECHNICIEN", "RESPONSABLE", "ADMIN"))
):
    return await mission_controller.get_controller(obj_id, session)


@router.put(
    "/{obj_id}",
    response_model=MissionRead
)
async def update(
    obj_id: UUID,
    data: MissionUpdate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("TECHNICIEN", "RESPONSABLE", "ADMIN"))
):
    return await mission_controller.update_controller(obj_id, data, session)


@router.delete(
    "/{obj_id}",
    status_code=status.HTTP_200_OK
)
async def delete(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await mission_controller.delete_controller(obj_id, session)


@router.post(
    "/{obj_id}/etapes",
    response_model=EtapeMissionRead,
    status_code=status.HTTP_201_CREATED
)
async def add_etape(
    obj_id: UUID,
    data: EtapeMissionBase,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await mission_controller.add_etape_controller(obj_id, data, session)


@router.get(
    "/{obj_id}/etapes",
    response_model=list[EtapeMissionRead]
)
async def get_etapes(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("TECHNICIEN", "RESPONSABLE", "ADMIN"))
):
    return await mission_controller.get_etapes_controller(obj_id, session)
