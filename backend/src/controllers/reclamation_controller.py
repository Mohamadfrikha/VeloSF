from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError

from src.schemas.reclamation_schema import ReclamationCreate, ReclamationUpdate
from src.services import reclamation_service
from src.services import velo_service, utilisateur_service


async def create_controller(data: ReclamationCreate, session: AsyncSession):
    # Vérifier existence du vélo
    velo = await velo_service.get_velo_by_id(session, data.velo_id)
    if velo is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vélo introuvable"
        )

    # Vérifier existence de l'utilisateur / technicien
    tech = await utilisateur_service.get_by_id(session, data.technicien_id)
    if tech is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Technicien introuvable"
        )

    return await reclamation_service.create(session, data)


async def get_all_controller(session: AsyncSession):
    return await reclamation_service.get_all(session)


async def get_controller(obj_id: UUID, session: AsyncSession):
    obj = await reclamation_service.get_by_id(session, obj_id)
    if obj is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Réclamation introuvable"
        )
    return obj


async def update_controller(
    obj_id: UUID,
    data: ReclamationUpdate,
    session: AsyncSession
):
    obj = await get_controller(obj_id, session)
    return await reclamation_service.update(session, obj, data)


async def delete_controller(obj_id: UUID, session: AsyncSession):
    obj = await get_controller(obj_id, session)
    try:
        await reclamation_service.delete(session, obj)
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Impossible de supprimer cette réclamation : elle est liée à une réparation."
        )
    return {"message": "Réclamation supprimée avec succès"}
