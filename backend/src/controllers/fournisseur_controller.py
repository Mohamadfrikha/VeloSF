from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession

from src.schemas.fournisseur_schema import (
    FournisseurCreate,
    FournisseurUpdate
)
from src.services import fournisseur_service


async def ajouter_fournisseur(data: FournisseurCreate, session: AsyncSession):
    return await fournisseur_service.ajouter_fournisseur(data, session)


async def get_fournisseurs(session: AsyncSession):
    return await fournisseur_service.get_fournisseurs(session)


async def get_fournisseur(fournisseur_id: UUID, session: AsyncSession):
    return await fournisseur_service.get_fournisseur(fournisseur_id, session)


async def modifier_fournisseur(
    fournisseur_id: UUID,
    data: FournisseurUpdate,
    session: AsyncSession
):
    return await fournisseur_service.modifier_fournisseur(
        fournisseur_id, data, session
    )


async def supprimer_fournisseur(fournisseur_id: UUID, session: AsyncSession):
    return await fournisseur_service.supprimer_fournisseur(
        fournisseur_id, session
    )