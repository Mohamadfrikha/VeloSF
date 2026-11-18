
from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.config.database import get_session
from src.controllers import location_controller
from src.core.auth import require_roles

from src.schemas.location_schema import (
    LocationCreate,
    LocationUpdate,
    LocationRead,
    LocationRetour
)


router = APIRouter(
    prefix="/locations",
    tags=["Locations"]
)


# Créer une location : CLIENT ou RESPONSABLE
@router.post(
    "/",
    response_model=LocationRead,
    status_code=status.HTTP_201_CREATED
)
async def create(
    data: LocationCreate,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(
        require_roles("ABONNE")
    )
):
    return await location_controller.create_controller(data, session)


# Récupérer toutes les locations : ADMIN ou RESPONSABLE
@router.get("/", response_model=list[LocationRead])
async def get_all(
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(
        require_roles("ADMIN", "RESPONSABLE")
    )
):
    return await location_controller.get_all_controller(session)


# Récupérer une location par ID : ADMIN ou RESPONSABLE
@router.get("/{obj_id}", response_model=LocationRead)
async def get(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(
        require_roles("ADMIN", "RESPONSABLE","TECHNICIEN")
    )
):
    return await location_controller.get_controller(obj_id, session)


# Modifier une location : ADMIN ou RESPONSABLE
@router.put("/{obj_id}", response_model=LocationRead)
async def update(
    obj_id: UUID,
    data: LocationUpdate,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(
        require_roles("ADMIN", "RESPONSABLE")
    )
):
    return await location_controller.update_controller(
        obj_id, data, session
    )


# Retourner un vélo : ADMIN, RESPONSABLE ou TECHNICIEN
@router.patch("/{obj_id}/retour", response_model=LocationRead)
async def retourner_velo(
    obj_id: UUID,
    data: LocationRetour,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(
        require_roles("ABONNE")
    )
):
    return await location_controller.retourner_velo_controller(
        obj_id,
        data.station_arrivee_id,
        session
    )


# Supprimer une location : ADMIN uniquement
@router.delete("/{obj_id}")
async def delete(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(
        require_roles("ADMIN")
    )
):
    return await location_controller.delete_controller(obj_id, session)
