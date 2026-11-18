
from uuid import UUID
from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from src.services import type_velo_service
from src.schemas.type_velo_schema import TypeVeloCreate, TypeVeloUpdate


async def create_controller(data: TypeVeloCreate, session: AsyncSession):
    return await type_velo_service.create(session, data)


async def get_all_controller(session: AsyncSession):
    return await type_velo_service.get_all(session)


async def get_controller(obj_id: UUID, session: AsyncSession):
    obj = await type_velo_service.get_by_id(session, obj_id)
    if obj is None:
        raise HTTPException(status_code=404, detail="Type de vélo introuvable")
    return obj


async def update_controller(obj_id: UUID, data: TypeVeloUpdate, session: AsyncSession):
    obj = await get_controller(obj_id, session)
    return await type_velo_service.update(session, obj, data)


async def delete_controller(obj_id: UUID, session: AsyncSession):
    obj = await get_controller(obj_id, session)
    await type_velo_service.delete(session, obj)
