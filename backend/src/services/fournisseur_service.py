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
    arg1,
    arg2
):
    if isinstance(arg1, AsyncSession):
        session: AsyncSession = arg1
        data: FournisseurCreate = arg2
    else:
        data: FournisseurCreate = arg1
        session: AsyncSession = arg2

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


async def get_fournisseur_par_id(
    arg1,
    arg2 = None
):
    if isinstance(arg1, AsyncSession):
        session: AsyncSession = arg1
        fournisseur_id: UUID = arg2
    else:
        fournisseur_id: UUID = arg1
        session: AsyncSession = arg2

    result = await session.execute(
        select(Fournisseur).where(
            Fournisseur.id == fournisseur_id
        )
    )

    return result.scalar_one_or_none()


async def get_fournisseur(
    arg1,
    arg2 = None
):
    if isinstance(arg1, AsyncSession):
        session: AsyncSession = arg1
        fournisseur_id: UUID = arg2
    else:
        fournisseur_id: UUID = arg1
        session: AsyncSession = arg2

    fournisseur = await get_fournisseur_par_id(session, fournisseur_id)

    if fournisseur is None:
        raise HTTPException(
            status_code=404,
            detail="Fournisseur introuvable."
        )

    return fournisseur


async def modifier_fournisseur(
    arg1,
    arg2,
    arg3 = None
):
    if isinstance(arg1, AsyncSession):
        session: AsyncSession = arg1
        fournisseur_or_id = arg2
        data: FournisseurUpdate = arg3
    else:
        fournisseur_or_id = arg1
        data: FournisseurUpdate = arg2
        session: AsyncSession = arg3

    if isinstance(fournisseur_or_id, UUID):
        fournisseur = await get_fournisseur(session, fournisseur_or_id)
    else:
        fournisseur = fournisseur_or_id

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
    arg1,
    arg2 = None
):
    if isinstance(arg1, AsyncSession):
        session: AsyncSession = arg1
        fournisseur_or_id = arg2
    else:
        fournisseur_or_id = arg1
        session: AsyncSession = arg2

    if isinstance(fournisseur_or_id, UUID):
        fournisseur = await get_fournisseur(session, fournisseur_or_id)
    else:
        fournisseur = fournisseur_or_id

    await session.delete(fournisseur)
    await session.commit()

    return {"message": "Fournisseur supprimé avec succès."}
