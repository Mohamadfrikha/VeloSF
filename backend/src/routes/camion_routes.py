from uuid import UUID
from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.config.database import get_session
from src.controllers import camion_controller
from src.core.auth import require_roles
from src.schemas.camion_schema import (
    CamionCreate,
    CamionUpdate,
    CamionRead
)

router = APIRouter(
    prefix="/api/camions",
    tags=["Camions"]
)


@router.post(
    "/",
    response_model=CamionRead,
    status_code=status.HTTP_201_CREATED
)
async def create(
    data: CamionCreate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await camion_controller.create_controller(data, session)


@router.get(
    "/",
    response_model=list[CamionRead]
)
async def get_all(
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("RESPONSABLE", "ADMIN", "TECHNICIEN"))
):
    return await camion_controller.get_all_controller(session)


@router.get(
    "/{obj_id}",
    response_model=CamionRead
)
async def get_one(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("RESPONSABLE", "ADMIN", "TECHNICIEN"))
):
    return await camion_controller.get_controller(obj_id, session)


@router.put(
    "/{obj_id}",
    response_model=CamionRead
)
async def update(
    obj_id: UUID,
    data: CamionUpdate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await camion_controller.update_controller(obj_id, data, session)


@router.delete(
    "/{obj_id}",
    status_code=status.HTTP_200_OK
)
async def delete(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await camion_controller.delete_controller(obj_id, session)
