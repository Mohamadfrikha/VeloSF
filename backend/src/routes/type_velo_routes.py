from uuid import UUID
from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.config.database import get_session
from src.schemas.type_velo_schema import TypeVeloCreate, TypeVeloUpdate, TypeVeloRead
from src.controllers import type_velo_controller
from src.core.auth import get_current_user, require_roles

router = APIRouter(prefix="/api/types-velos", tags=["Types de vélos"])


# Création type vélo : RESPONSABLE ou ADMIN
@router.post("/", response_model=TypeVeloRead, status_code=status.HTTP_201_CREATED)
async def create(
    data: TypeVeloCreate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("ADMIN", "RESPONSABLE"))
):
    return await type_velo_controller.create_controller(data, session)


# Consultation : Tout utilisateur authentifié
@router.get("", response_model=list[TypeVeloRead], include_in_schema=False)
@router.get("/", response_model=list[TypeVeloRead])
async def get_all(
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user)
):
    return await type_velo_controller.get_all_controller(session)


@router.get("/{obj_id}", response_model=TypeVeloRead)
async def get_one(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user)
):
    return await type_velo_controller.get_controller(obj_id, session)


# Modification : RESPONSABLE ou ADMIN
@router.put("/{obj_id}", response_model=TypeVeloRead)
async def update(
    obj_id: UUID,
    data: TypeVeloUpdate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("ADMIN", "RESPONSABLE"))
):
    return await type_velo_controller.update_controller(obj_id, data, session)


# Suppression : ADMIN ou RESPONSABLE
@router.delete("/{obj_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("ADMIN", "RESPONSABLE"))
):
    await type_velo_controller.delete_controller(obj_id, session)
