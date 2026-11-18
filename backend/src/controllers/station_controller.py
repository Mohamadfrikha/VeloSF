
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError

from src.schemas.station_schema import StationCreate, StationUpdate
from src.services import station_service


async def create_station_controller(
    data: StationCreate,
    session: AsyncSession
):
    return await station_service.create_station(session, data)


async def get_all_stations_controller(
    session: AsyncSession
):
    return await station_service.get_all_stations(session)


async def get_station_controller(
    station_id: UUID,
    session: AsyncSession
):
    station = await station_service.get_station_by_id(
        session, station_id
    )

    if station is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Station introuvable"
        )

    return station


async def update_station_controller(
    station_id: UUID,
    data: StationUpdate,
    session: AsyncSession
):
    station = await get_station_controller(station_id, session)

    return await station_service.update_station(
        session, station, data
    )


async def delete_station_controller(
    station_id: UUID,
    session: AsyncSession
):
    station = await get_station_controller(station_id, session)

    try:
        await station_service.delete_station(session, station)

    except IntegrityError:
        await session.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Impossible de supprimer cette station : elle est liée à d'autres données."
        )
