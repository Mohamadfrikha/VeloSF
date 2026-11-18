from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException

from src.models.fournisseur import Fournisseur
from src.schemas.fournisseur_schema import (
    FournisseurCreate,
    FournisseurUpdate
)


async def ajouter_fournisseur(
    data: FournisseurCreate,
    session: AsyncSession
):
    fournisseur = Fournisseur(**data.model_dump())

    session.add(fournisseur)

    try:
        await session.commit()
        await session.refresh(fournisseur)
        return fournisseur
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=409,
            detail="Cet email existe déjà."
        )


async def get_fournisseurs(session: AsyncSession):
    result = await session.execute(
        select(Fournisseur).order_by(Fournisseur.nom)
    )
    return result.scalars().all()


async def get_fournisseur(
    fournisseur_id: UUID,
    session: AsyncSession
):
    result = await session.execute(
        select(Fournisseur).where(
            Fournisseur.id == fournisseur_id
        )
    )

    fournisseur = result.scalar_one_or_none()

    if fournisseur is None:
        raise HTTPException(
            status_code=404,
            detail="Fournisseur introuvable."
        )

    return fournisseur


async def modifier_fournisseur(
    fournisseur_id: UUID,
    data: FournisseurUpdate,
    session: AsyncSession
):
    fournisseur = await get_fournisseur(fournisseur_id, session)

    modifications = data.model_dump(exclude_unset=True)

    for key, value in modifications.items():
        setattr(fournisseur, key, value)

    fournisseur.date_modification = datetime.now(timezone.utc)

    try:
        await session.commit()
        await session.refresh(fournisseur)
        return fournisseur
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=409,
            detail="Cet email est déjà utilisé."
        )


async def supprimer_fournisseur(
    fournisseur_id: UUID,
    session: AsyncSession
):
    fournisseur = await get_fournisseur(fournisseur_id, session)

    await session.delete(fournisseur)
    await session.commit()

    return {"message": "Fournisseur supprimé avec succès."}