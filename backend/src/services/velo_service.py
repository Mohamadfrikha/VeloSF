from datetime import datetime, timezone
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.velo import Velo
from src.schemas.velo_schema import VeloCreate, VeloUpdate


async def ajouter_velo(arg1, arg2):
    if isinstance(arg1, AsyncSession):
        session: AsyncSession = arg1
        data: VeloCreate = arg2
    else:
        data: VeloCreate = arg1
        session: AsyncSession = arg2

    velo = Velo(**data.model_dump())

    session.add(velo)

    try:
        await session.commit()
        await session.refresh(velo)
        return velo
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=409,
            detail="Numéro de série déjà utilisé ou référence invalide."
        )


async def get_velos(session: AsyncSession):
    result = await session.execute(
        select(Velo).order_by(Velo.numero_serie)
    )
    return result.scalars().all()


async def get_velo_by_id(session: AsyncSession, velo_id: UUID):
    result = await session.execute(
        select(Velo).where(Velo.id == velo_id)
    )
    return result.scalar_one_or_none()


async def get_velo(arg1, arg2):
    if isinstance(arg1, AsyncSession):
        session: AsyncSession = arg1
        velo_id: UUID = arg2
    else:
        velo_id: UUID = arg1
        session: AsyncSession = arg2

    result = await session.execute(
        select(Velo).where(Velo.id == velo_id)
    )

    velo = result.scalar_one_or_none()

    if not velo:
        raise HTTPException(
            status_code=404,
            detail="Vélo introuvable."
        )

    return velo


async def modifier_velo(
    arg1,
    arg2,
    arg3 = None
):
    if isinstance(arg1, AsyncSession):
        session: AsyncSession = arg1
        velo_or_id = arg2
        data: VeloUpdate = arg3
    else:
        velo_or_id = arg1
        data: VeloUpdate = arg2
        session: AsyncSession = arg3

    if isinstance(velo_or_id, UUID):
        velo = await get_velo(velo_or_id, session)
    else:
        velo = velo_or_id

    modifications = data.model_dump(exclude_unset=True)

    for key, value in modifications.items():
        setattr(velo, key, value)

    velo.date_modification = datetime.now(timezone.utc)

    try:
        await session.commit()
        await session.refresh(velo)
        return velo
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=409,
            detail="Modification impossible : données invalides."
        )


async def supprimer_velo(arg1, arg2 = None):
    if isinstance(arg1, AsyncSession):
        session: AsyncSession = arg1
        velo_or_id = arg2
    else:
        velo_or_id = arg1
        session: AsyncSession = arg2

    if isinstance(velo_or_id, UUID):
        velo = await get_velo(velo_or_id, session)
    else:
        velo = velo_or_id

    await session.delete(velo)

    try:
        await session.commit()
        return {"message": "Vélo supprimé avec succès."}
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=409,
            detail="Impossible de supprimer ce vélo car il est lié à d'autres opérations."
        )
