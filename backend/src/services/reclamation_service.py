from uuid import UUID
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.reclamation import Reclamation
from src.models.velo import Velo, StatutVelo
from src.schemas.reclamation_schema import ReclamationCreate, ReclamationUpdate


async def create(session: AsyncSession, data: ReclamationCreate):
    reclamation = Reclamation(**data.model_dump())
    session.add(reclamation)

    # Mettre à jour le statut du vélo en panne
    velo_statement = select(Velo).where(Velo.id == data.velo_id)
    velo_result = await session.execute(velo_statement)
    velo = velo_result.scalar_one_or_none()
    if velo:
        velo.statut = StatutVelo.EN_PANNE

    await session.commit()
    await session.refresh(reclamation)
    return reclamation


async def get_all(session: AsyncSession):
    statement = select(Reclamation)
    result = await session.execute(statement)
    return result.scalars().all()


async def get_by_id(session: AsyncSession, obj_id: UUID):
    statement = select(Reclamation).where(Reclamation.id == obj_id)
    result = await session.execute(statement)
    return result.scalar_one_or_none()


async def get_by_technicien(session: AsyncSession, technicien_id: UUID):
    statement = select(Reclamation).where(Reclamation.technicien_id == technicien_id)
    result = await session.execute(statement)
    return result.scalars().all()


async def get_by_velo(session: AsyncSession, velo_id: UUID):
    statement = select(Reclamation).where(Reclamation.velo_id == velo_id)
    result = await session.execute(statement)
    return result.scalars().all()


async def update(
    session: AsyncSession,
    reclamation: Reclamation,
    data: ReclamationUpdate
):
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(reclamation, key, value)

    await session.commit()
    await session.refresh(reclamation)
    return reclamation


async def delete(session: AsyncSession, reclamation: Reclamation):
    await session.delete(reclamation)
    await session.commit()
