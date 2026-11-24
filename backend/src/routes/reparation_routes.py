from uuid import UUID
from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.config.database import get_session
from src.controllers import reparation_controller
from src.core.auth import require_roles
from src.schemas.reparation_schema import (
    ReparationCreate,
    ReparationUpdate,
    ReparationRead
)

router = APIRouter(
    prefix="/api/reparations",
    tags=["Réparations"]
)


@router.post(
    "/",
    response_model=ReparationRead,
    status_code=status.HTTP_201_CREATED
)
async def create(
    data: ReparationCreate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await reparation_controller.create_controller(data, session)


@router.get("", response_model=list[ReparationRead], include_in_schema=False)
@router.get(
    "/",
    response_model=list[ReparationRead]
)
async def get_all(
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("TECHNICIEN", "RESPONSABLE", "ADMIN"))
):
    return await reparation_controller.get_all_controller(session)


@router.get(
    "/{obj_id}",
    response_model=ReparationRead
)
async def get_one(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("TECHNICIEN", "RESPONSABLE", "ADMIN"))
):
    return await reparation_controller.get_controller(obj_id, session)


@router.put(
    "/{obj_id}",
    response_model=ReparationRead
)
async def update(
    obj_id: UUID,
    data: ReparationUpdate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("TECHNICIEN", "RESPONSABLE", "ADMIN"))
):
    return await reparation_controller.update_controller(obj_id, data, session)


@router.delete(
    "/{obj_id}",
    status_code=status.HTTP_200_OK
)
async def delete(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await reparation_controller.delete_controller(obj_id, session)
