from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError

from src.schemas.camion_schema import CamionCreate, CamionUpdate
from src.services import camion_service


async def create_controller(data: CamionCreate, session: AsyncSession):
    existing = await camion_service.get_by_immatriculation(session, data.immatriculation)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Un camion avec cette immatriculation existe déjà"
        )
    return await camion_service.create(session, data)


async def get_all_controller(session: AsyncSession):
    return await camion_service.get_all(session)


async def get_controller(obj_id: UUID, session: AsyncSession):
    obj = await camion_service.get_by_id(session, obj_id)
    if obj is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Camion introuvable"
        )
    return obj


async def update_controller(obj_id: UUID, data: CamionUpdate, session: AsyncSession):
    obj = await get_controller(obj_id, session)

    if data.immatriculation is not None:
        existing = await camion_service.get_by_immatriculation(session, data.immatriculation)
        if existing and existing.id != obj_id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Un autre camion utilise déjà cette immatriculation"
            )

    return await camion_service.update(session, obj, data)


async def delete_controller(obj_id: UUID, session: AsyncSession):
    obj = await get_controller(obj_id, session)
    try:
        await camion_service.delete(session, obj)
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Impossible de supprimer ce camion : il est assigné à une mission."
        )
    return {"message": "Camion supprimé avec succès"}
