
from uuid import UUID

from fastapi import HTTPException

from sqlalchemy.ext.asyncio import AsyncSession

from src.services import location_service
from src.schemas.location_schema import (
    LocationCreate,
    LocationUpdate
)


# Créer une location
async def create_controller(
    data: LocationCreate,
    session: AsyncSession
):
    return await location_service.create(session, data)


# Récupérer toutes les locations
async def get_all_controller(session: AsyncSession):
    return await location_service.get_all(session)


# Récupérer une location par ID
async def get_controller(
    obj_id: UUID,
    session: AsyncSession
):
    obj = await location_service.get_by_id(session, obj_id)

    if obj is None:
        raise HTTPException(
            status_code=404,
            detail="Location introuvable"
        )

    return obj


# Modifier une location
async def update_controller(
    obj_id: UUID,
    data: LocationUpdate,
    session: AsyncSession
):
    obj = await get_controller(obj_id, session)

    return await location_service.update(session, obj, data)


# Retourner un vélo
async def retourner_velo_controller(
    obj_id: UUID,
    station_arrivee_id: UUID,
    session: AsyncSession
):
    obj = await get_controller(obj_id, session)

    if obj.statut != "EN_COURS":
        raise HTTPException(
            status_code=400,
            detail="Cette location n'est pas en cours"
        )

    return await location_service.retourner_velo(
        session,
        obj,
        station_arrivee_id
    )


# Supprimer une location
async def delete_controller(
    obj_id: UUID,
    session: AsyncSession
):
    obj = await get_controller(obj_id, session)

    await location_service.delete(session, obj)

    return {"message": "Location supprimée avec succès"}
