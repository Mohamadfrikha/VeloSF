
from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.config.database import get_session
from src.controllers import velo_controller
from src.schemas.velo_schema import (
    VeloCreate,
    VeloUpdate,
    VeloRead
)
from src.core.auth import get_current_user, require_roles


router = APIRouter(
    prefix="/api/velos",
    tags=["Vélos"]
)


@router.post(
    "/",
    response_model=VeloRead,
    status_code=status.HTTP_201_CREATED
)
async def ajouter(
    data: VeloCreate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("ADMIN", "RESPONSABLE"))
):
    return await velo_controller.ajouter_velo(data, session)


@router.get("", response_model=list[VeloRead], include_in_schema=False)
@router.get(
    "/",
    response_model=list[VeloRead]
)
async def lister(
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user)
):
    return await velo_controller.get_velos(session)


@router.get(
    "/{velo_id}",
    response_model=VeloRead
)
async def consulter(
    velo_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user)
):
    return await velo_controller.get_velo(velo_id, session)


@router.put(
    "/{velo_id}",
    response_model=VeloRead
)
async def modifier(
    velo_id: UUID,
    data: VeloUpdate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("ADMIN", "RESPONSABLE"))
):
    return await velo_controller.modifier_velo(
        velo_id, data, session
    )


@router.delete("/{velo_id}")
async def supprimer(
    velo_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("ADMIN"))
):
    return await velo_controller.supprimer_velo(
        velo_id, session
    )
