from uuid import UUID
from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.config.database import get_session
from src.controllers import itineraire_controller
from src.core.auth import require_roles
from src.schemas.itineraire_schema import (
    ItineraireCreate,
    ItineraireUpdate,
    ItineraireRead
)

router = APIRouter(
    prefix="/api/itineraires",
    tags=["Itinéraires"]
)


@router.post(
    "/",
    response_model=ItineraireRead,
    status_code=status.HTTP_201_CREATED
)
async def create(
    data: ItineraireCreate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await itineraire_controller.create_controller(data, session)


@router.get(
    "/",
    response_model=list[ItineraireRead]
)
async def get_all(
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("RESPONSABLE", "ADMIN", "TECHNICIEN"))
):
    return await itineraire_controller.get_all_controller(session)


@router.get(
    "/{obj_id}",
    response_model=ItineraireRead
)
async def get_one(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("RESPONSABLE", "ADMIN", "TECHNICIEN"))
):
    return await itineraire_controller.get_controller(obj_id, session)


@router.put(
    "/{obj_id}",
    response_model=ItineraireRead
)
async def update(
    obj_id: UUID,
    data: ItineraireUpdate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await itineraire_controller.update_controller(obj_id, data, session)


@router.delete(
    "/{obj_id}",
    status_code=status.HTTP_200_OK
)
async def delete(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await itineraire_controller.delete_controller(obj_id, session)
