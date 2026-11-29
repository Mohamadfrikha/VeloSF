
from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.config.database import get_session
from src.schemas.station_schema import (
    StationCreate,
    StationUpdate,
    StationRead
)
from src.controllers import station_controller
from src.core.auth import get_current_user, require_roles


router = APIRouter(
    prefix="/api/stations",
    tags=["Stations"]
)


# Ajouter une station : ADMIN ou RESPONSABLE
@router.post(
    "/",
    response_model=StationRead,
    status_code=status.HTTP_201_CREATED
)
async def create_station(
    data: StationCreate,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(
        require_roles("ADMIN", "RESPONSABLE")
    )
):
    return await station_controller.create_station_controller(
        data, session
    )


# Consulter toutes les stations : utilisateur authentifié
@router.get("", response_model=list[StationRead], include_in_schema=False)
@router.get("/", response_model=list[StationRead])
async def get_all_stations(
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(get_current_user)
):
    return await station_controller.get_all_stations_controller(
        session
    )


# Consulter une station
@router.get("/{station_id}", response_model=StationRead)
async def get_station(
    station_id: UUID,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(get_current_user)
):
    return await station_controller.get_station_controller(
        station_id, session
    )


# Modifier : ADMIN ou RESPONSABLE
@router.put("/{station_id}", response_model=StationRead)
async def update_station(
    station_id: UUID,
    data: StationUpdate,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(
        require_roles("ADMIN", "RESPONSABLE")
    )
):
    return await station_controller.update_station_controller(
        station_id, data, session
    )


# Supprimer : ADMIN ou RESPONSABLE (matrice des rôles du README)
@router.delete(
    "/{station_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
async def delete_station(
    station_id: UUID,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(require_roles("ADMIN", "RESPONSABLE"))
):
    await station_controller.delete_station_controller(
        station_id, session
    )
