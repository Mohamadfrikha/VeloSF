
from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.services import utilisateur_service
from src.schemas.utilisateur_schema import UtilisateurCreate, UtilisateurUpdate


async def create_controller(data: UtilisateurCreate, session: AsyncSession):
    return await utilisateur_service.create(session, data)


async def get_all_controller(session: AsyncSession):
    return await utilisateur_service.get_all(session)


async def get_controller(obj_id: UUID, session: AsyncSession):
    obj = await utilisateur_service.get_by_id(session, obj_id)
    if obj is None:
        raise HTTPException(status_code=404, detail="Utilisateur introuvable")
    return obj


async def update_controller(obj_id: UUID, data: UtilisateurUpdate, session: AsyncSession):
    obj = await get_controller(obj_id, session)
    return await utilisateur_service.update(session, obj, data)


async def delete_controller(obj_id: UUID, session: AsyncSession):
    obj = await get_controller(obj_id, session)
    await utilisateur_service.delete(session, obj)
