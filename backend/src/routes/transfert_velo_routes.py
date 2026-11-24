from uuid import UUID
from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.config.database import get_session
from src.controllers import transfert_velo_controller
from src.core.auth import require_roles
from src.schemas.transfert_velo_schema import (
    TransfertVeloCreate,
    TransfertVeloRead
)

router = APIRouter(
    prefix="/api/transferts-velos",
    tags=["Transferts de vélos"]
)


@router.post(
    "/",
    response_model=TransfertVeloRead,
    status_code=status.HTTP_201_CREATED
)
async def create(
    data: TransfertVeloCreate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("TECHNICIEN", "RESPONSABLE", "ADMIN"))
):
    return await transfert_velo_controller.create_controller(data, session)


@router.get(
    "/",
    response_model=list[TransfertVeloRead]
)
async def get_all(
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("TECHNICIEN", "RESPONSABLE", "ADMIN"))
):
    return await transfert_velo_controller.get_all_controller(session)


@router.get(
    "/mission/{mission_id}",
    response_model=list[TransfertVeloRead]
)
async def get_by_mission(
    mission_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("TECHNICIEN", "RESPONSABLE", "ADMIN"))
):
    return await transfert_velo_controller.get_by_mission_controller(mission_id, session)


@router.get(
    "/{obj_id}",
    response_model=TransfertVeloRead
)
async def get_one(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("TECHNICIEN", "RESPONSABLE", "ADMIN"))
):
    return await transfert_velo_controller.get_controller(obj_id, session)


@router.delete(
    "/{obj_id}",
    status_code=status.HTTP_200_OK
)
async def delete(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await transfert_velo_controller.delete_controller(obj_id, session)
