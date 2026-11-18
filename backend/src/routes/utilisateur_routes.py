
from uuid import UUID
from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.config.database import get_session
from src.schemas.utilisateur_schema import UtilisateurCreate, UtilisateurUpdate, UtilisateurRead
from src.controllers import utilisateur_controller

router = APIRouter(prefix="/api/utilisateurs", tags=["Utilisateurs"])


@router.post("/", response_model=UtilisateurRead, status_code=201)
async def create(data: UtilisateurCreate, session: AsyncSession = Depends(get_session)):
    return await utilisateur_controller.create_controller(data, session)


@router.get("/", response_model=list[UtilisateurRead])
async def get_all(session: AsyncSession = Depends(get_session)):
    return await utilisateur_controller.get_all_controller(session)


@router.get("/{obj_id}", response_model=UtilisateurRead)
async def get_one(obj_id: UUID, session: AsyncSession = Depends(get_session)):
    return await utilisateur_controller.get_controller(obj_id, session)


@router.put("/{obj_id}", response_model=UtilisateurRead)
async def update(obj_id: UUID, data: UtilisateurUpdate, session: AsyncSession = Depends(get_session)):
    return await utilisateur_controller.update_controller(obj_id, data, session)


@router.delete("/{obj_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete(obj_id: UUID, session: AsyncSession = Depends(get_session)):
    await utilisateur_controller.delete_controller(obj_id, session)
