
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.utilisateur import Utilisateur
from src.schemas.utilisateur_schema import UtilisateurCreate, UtilisateurUpdate


# Ajouter un utilisateur
async def create(session: AsyncSession, data: UtilisateurCreate):
    utilisateur = Utilisateur(**data.model_dump())

    session.add(utilisateur)
    await session.commit()
    await session.refresh(utilisateur)

    return utilisateur


# Récupérer tous les utilisateurs
async def get_all(session: AsyncSession):
    statement = select(Utilisateur)
    result = await session.execute(statement)

    return result.scalars().all()


# Récupérer un utilisateur par ID
async def get_by_id(session: AsyncSession, obj_id: UUID):
    statement = select(Utilisateur).where(Utilisateur.id == obj_id)
    result = await session.execute(statement)

    return result.scalar_one_or_none()


# Modifier un utilisateur
async def update(
    session: AsyncSession,
    utilisateur: Utilisateur,
    data: UtilisateurUpdate
):
    update_data = data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(utilisateur, key, value)

    await session.commit()
    await session.refresh(utilisateur)

    return utilisateur


# Supprimer un utilisateur
async def delete(session: AsyncSession, utilisateur: Utilisateur):
    await session.delete(utilisateur)
    await session.commit()
