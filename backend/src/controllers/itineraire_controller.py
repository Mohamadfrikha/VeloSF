from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError

from src.schemas.itineraire_schema import ItineraireCreate, ItineraireUpdate
from src.services import itineraire_service
from src.services import utilisateur_service


async def create_controller(data: ItineraireCreate, session: AsyncSession):
    responsable = await utilisateur_service.get_by_id(session, data.responsable_id)
    if responsable is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Responsable introuvable"
        )
    return await itineraire_service.create(session, data)


async def get_all_controller(session: AsyncSession):
    return await itineraire_service.get_all(session)


async def get_controller(obj_id: UUID, session: AsyncSession):
    obj = await itineraire_service.get_by_id(session, obj_id)
    if obj is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Itinéraire introuvable"
        )
    return obj


async def update_controller(obj_id: UUID, data: ItineraireUpdate, session: AsyncSession):
    obj = await get_controller(obj_id, session)

    if data.responsable_id is not None:
        responsable = await utilisateur_service.get_by_id(session, data.responsable_id)
        if responsable is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Responsable introuvable"
            )

    return await itineraire_service.update(session, obj, data)


async def delete_controller(obj_id: UUID, session: AsyncSession):
    obj = await get_controller(obj_id, session)
    try:
        await itineraire_service.delete(session, obj)
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Impossible de supprimer cet itinéraire : il est associé à une mission."
        )
    return {"message": "Itinéraire supprimé avec succès"}
