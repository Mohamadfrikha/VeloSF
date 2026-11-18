
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.station import Station
from src.schemas.station_schema import StationCreate, StationUpdate


async def create_station(
    session: AsyncSession,
    data: StationCreate
):
    station = Station(**data.model_dump())

    session.add(station)
    await session.commit()
    await session.refresh(station)

    return station


async def get_all_stations(session: AsyncSession):
    result = await session.execute(select(Station))
    return result.scalars().all()


async def get_station_by_id(
    session: AsyncSession,
    station_id: UUID
):
    result = await session.execute(
        select(Station).where(Station.id == station_id)
    )

    return result.scalar_one_or_none()


async def update_station(
    session: AsyncSession,
    station: Station,
    data: StationUpdate
):
    update_data = data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(station, key, value)

    await session.commit()
    await session.refresh(station)

    return station


async def delete_station(
    session: AsyncSession,
    station: Station
):
    await session.delete(station)
    await session.commit()
