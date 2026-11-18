
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from src.schemas.velo_schema import VeloCreate, VeloUpdate
from src.services import velo_service


async def ajouter_velo(data: VeloCreate, session: AsyncSession):
    return await velo_service.ajouter_velo(data, session)


async def get_velos(session: AsyncSession):
    return await velo_service.get_velos(session)


async def get_velo(velo_id: UUID, session: AsyncSession):
    return await velo_service.get_velo(velo_id, session)


async def modifier_velo(
    velo_id: UUID,
    data: VeloUpdate,
    session: AsyncSession
):
    return await velo_service.modifier_velo(
        velo_id, data, session
    )


async def supprimer_velo(velo_id: UUID, session: AsyncSession):
    return await velo_service.supprimer_velo(
        velo_id, session
    )
