from uuid import UUID
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.camion import Camion
from src.schemas.camion_schema import CamionCreate, CamionUpdate


async def create(session: AsyncSession, data: CamionCreate):
    camion = Camion(**data.model_dump())
    session.add(camion)
    await session.commit()
    await session.refresh(camion)
    return camion


async def get_all(session: AsyncSession):
    statement = select(Camion)
    result = await session.execute(statement)
    return result.scalars().all()


async def get_by_id(session: AsyncSession, obj_id: UUID):
    statement = select(Camion).where(Camion.id == obj_id)
    result = await session.execute(statement)
    return result.scalar_one_or_none()


async def get_by_immatriculation(session: AsyncSession, immatriculation: str):
    statement = select(Camion).where(Camion.immatriculation == immatriculation)
    result = await session.execute(statement)
    return result.scalar_one_or_none()


async def update(session: AsyncSession, camion: Camion, data: CamionUpdate):
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(camion, key, value)

    await session.commit()
    await session.refresh(camion)
    return camion


async def delete(session: AsyncSession, camion: Camion):
    await session.delete(camion)
    await session.commit()
