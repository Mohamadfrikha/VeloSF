
from uuid import UUID
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.type_velo import TypeVelo
from src.schemas.type_velo_schema import TypeVeloCreate, TypeVeloUpdate


async def create(session: AsyncSession, data: TypeVeloCreate):
    obj = TypeVelo(**data.model_dump())
    session.add(obj)
    await session.commit()
    await session.refresh(obj)
    return obj


async def get_all(session: AsyncSession):
    result = await session.execute(select(TypeVelo))
    return result.scalars().all()


async def get_by_id(session: AsyncSession, obj_id: UUID):
    result = await session.execute(select(TypeVelo).where(TypeVelo.id == obj_id))
    return result.scalar_one_or_none()


async def update(session: AsyncSession, obj, data: TypeVeloUpdate):
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(obj, key, value)
    await session.commit()
    await session.refresh(obj)
    return obj


async def delete(session: AsyncSession, obj):
    await session.delete(obj)
    await session.commit()
