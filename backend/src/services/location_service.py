
from uuid import UUID
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.location import Location, StatutLocation
from src.schemas.location_schema import LocationCreate, LocationUpdate


# Créer une location (retrait du vélo)
async def create(session: AsyncSession, data: LocationCreate):
    location = Location(
        **data.model_dump(exclude_none=True)
    )

    session.add(location)
    await session.commit()
    await session.refresh(location)

    return location


# Récupérer toutes les locations
async def get_all(session: AsyncSession):
    statement = select(Location)
    result = await session.execute(statement)

    return result.scalars().all()


# Récupérer une location par ID
async def get_by_id(session: AsyncSession, obj_id: UUID):
    statement = select(Location).where(Location.id == obj_id)
    result = await session.execute(statement)

    return result.scalar_one_or_none()


# Modifier une location
async def update(
    session: AsyncSession,
    location: Location,
    data: LocationUpdate
):
    update_data = data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(location, key, value)

    await session.commit()
    await session.refresh(location)

    return location


# Retourner un vélo à une station
async def retourner_velo(
    session: AsyncSession,
    location: Location,
    station_arrivee_id: UUID
):
    location.date_retour = datetime.now(timezone.utc)
    location.station_arrivee_id = station_arrivee_id
    location.statut = StatutLocation.TERMINEE

    await session.commit()
    await session.refresh(location)

    return location


# Supprimer une location
async def delete(session: AsyncSession, location: Location):
    await session.delete(location)
    await session.commit()
