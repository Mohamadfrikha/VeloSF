from uuid import UUID
from fastapi import HTTPException
from sqlalchemy import exists, select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.reclamation import Reclamation, StatutReclamation
from src.models.reparation import Reparation, StatutReparation
from src.models.velo import Velo, StatutVelo
from src.schemas.reclamation_schema import ReclamationCreate, ReclamationUpdate


async def has_open_reclamation(session: AsyncSession, velo_id: UUID) -> bool:
    """Retourne True si le vélo possède déjà une réclamation ouverte sans réparation clôturée."""
    closed_reparation = exists().where(
        Reparation.reclamation_id == Reclamation.id,
        Reparation.statut.in_((StatutReparation.TERMINEE, StatutReparation.ANNULEE)),
    )
    stmt = select(Reclamation.id).where(
        Reclamation.velo_id == velo_id,
        Reclamation.statut != StatutReclamation.REJETEE,
        ~closed_reparation,
    )
    result = await session.execute(stmt)
    return result.scalar_one_or_none() is not None


async def create(session: AsyncSession, data: ReclamationCreate):
    if await has_open_reclamation(session, data.velo_id):
        raise HTTPException(
            status_code=409,
            detail="Une réclamation est déjà en cours pour ce vélo sans réparation terminée.",
        )

    reclamation = Reclamation(**data.model_dump())
    session.add(reclamation)

    # Mettre à jour le statut du vélo en panne s'il est actuellement disponible
    velo_statement = select(Velo).where(Velo.id == data.velo_id)
    velo_result = await session.execute(velo_statement)
    velo = velo_result.scalar_one_or_none()
    if velo and velo.statut == StatutVelo.DISPONIBLE:
        velo.statut = StatutVelo.EN_PANNE

    await session.commit()
    await session.refresh(reclamation)
    return reclamation


async def get_all(session: AsyncSession):
    statement = select(Reclamation)
    result = await session.execute(statement)
    return result.scalars().all()


async def get_by_id(session: AsyncSession, obj_id: UUID):
    statement = select(Reclamation).where(Reclamation.id == obj_id)
    result = await session.execute(statement)
    return result.scalar_one_or_none()


async def get_by_technicien(session: AsyncSession, technicien_id: UUID):
    statement = select(Reclamation).where(Reclamation.technicien_id == technicien_id)
    result = await session.execute(statement)
    return result.scalars().all()


async def get_by_velo(session: AsyncSession, velo_id: UUID):
    statement = select(Reclamation).where(Reclamation.velo_id == velo_id)
    result = await session.execute(statement)
    return result.scalars().all()


async def update(
    session: AsyncSession,
    reclamation: Reclamation,
    data: ReclamationUpdate
):
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(reclamation, key, value)

    if "statut" in update_data:
        velo_result = await session.execute(select(Velo).where(Velo.id == reclamation.velo_id))
        velo = velo_result.scalar_one_or_none()
        if velo:
            if reclamation.statut == StatutReclamation.REJETEE and velo.statut == StatutVelo.EN_PANNE:
                other_open = await session.execute(
                    select(Reclamation.id).where(
                        Reclamation.velo_id == reclamation.velo_id,
                        Reclamation.id != reclamation.id,
                        Reclamation.statut.in_([StatutReclamation.A_ETUDIER, StatutReclamation.VALIDEE]),
                    )
                )
                if other_open.scalar_one_or_none() is None:
                    velo.statut = StatutVelo.DISPONIBLE
            elif reclamation.statut == StatutReclamation.VALIDEE and velo.statut == StatutVelo.DISPONIBLE:
                velo.statut = StatutVelo.EN_PANNE

    await session.commit()
    await session.refresh(reclamation)
    return reclamation


async def delete(session: AsyncSession, reclamation: Reclamation):
    rep_res = await session.execute(
        select(Reparation.id).where(Reparation.reclamation_id == reclamation.id)
    )
    if rep_res.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=409,
            detail="Impossible de supprimer cette réclamation : une réparation a déjà été planifiée.",
        )

    velo_id = reclamation.velo_id
    await session.delete(reclamation)
    await session.flush()

    velo_res = await session.execute(select(Velo).where(Velo.id == velo_id))
    velo = velo_res.scalar_one_or_none()
    if velo and velo.statut == StatutVelo.EN_PANNE:
        if not await has_open_reclamation(session, velo_id):
            velo.statut = StatutVelo.DISPONIBLE

    await session.commit()
