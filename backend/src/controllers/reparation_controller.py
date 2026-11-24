from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.schemas.reparation_schema import ReparationCreate, ReparationUpdate
from src.services import reparation_service
from src.services import reclamation_service, utilisateur_service


async def create_controller(data: ReparationCreate, session: AsyncSession):
    # Vérifier que la réclamation existe
    reclamation = await reclamation_service.get_by_id(session, data.reclamation_id)
    if reclamation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Réclamation introuvable"
        )

    # Vérifier que le technicien existe
    technicien = await utilisateur_service.get_by_id(session, data.technicien_id)
    if technicien is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Technicien introuvable"
        )

    return await reparation_service.create(session, data)


async def get_all_controller(session: AsyncSession):
    return await reparation_service.get_all(session)


async def get_controller(obj_id: UUID, session: AsyncSession):
    obj = await reparation_service.get_by_id(session, obj_id)
    if obj is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Réparation introuvable"
        )
    return obj


async def update_controller(
    obj_id: UUID,
    data: ReparationUpdate,
    session: AsyncSession
):
    obj = await get_controller(obj_id, session)

    if data.technicien_id is not None:
        technicien = await utilisateur_service.get_by_id(session, data.technicien_id)
        if technicien is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Technicien introuvable"
            )

    return await reparation_service.update(session, obj, data)


async def delete_controller(obj_id: UUID, session: AsyncSession):
    obj = await get_controller(obj_id, session)
    await reparation_service.delete(session, obj)
    return {"message": "Réparation supprimée avec succès"}
