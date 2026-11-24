from uuid import UUID
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.itineraire import Itineraire
from src.schemas.itineraire_schema import ItineraireCreate, ItineraireUpdate


async def create(session: AsyncSession, data: ItineraireCreate):
    itineraire = Itineraire(**data.model_dump())
    session.add(itineraire)
    await session.commit()
    await session.refresh(itineraire)
    return itineraire


async def get_all(session: AsyncSession):
    statement = select(Itineraire)
    result = await session.execute(statement)
    return result.scalars().all()


async def get_by_id(session: AsyncSession, obj_id: UUID):
    statement = select(Itineraire).where(Itineraire.id == obj_id)
    result = await session.execute(statement)
    return result.scalar_one_or_none()


async def update(session: AsyncSession, itineraire: Itineraire, data: ItineraireUpdate):
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(itineraire, key, value)

    await session.commit()
    await session.refresh(itineraire)
    return itineraire


async def delete(session: AsyncSession, itineraire: Itineraire):
    await session.delete(itineraire)
    await session.commit()
