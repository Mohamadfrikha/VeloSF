from datetime import datetime, timezone
from uuid import UUID
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.reparation import Reparation, StatutReparation
from src.models.reclamation import Reclamation, StatutReclamation
from src.models.velo import Velo, StatutVelo
from src.schemas.reparation_schema import ReparationCreate, ReparationUpdate


async def create(session: AsyncSession, data: ReparationCreate):
    reparation = Reparation(**data.model_dump())
    if reparation.statut == StatutReparation.EN_COURS and reparation.date_debut is None:
        reparation.date_debut = datetime.now(timezone.utc)

    session.add(reparation)

    # Récupérer la réclamation pour mettre à jour son statut et celui du vélo
    rec_statement = select(Reclamation).where(Reclamation.id == data.reclamation_id)
    rec_result = await session.execute(rec_statement)
    rec = rec_result.scalar_one_or_none()
    if rec:
        if reparation.statut == StatutReparation.ANNULEE:
            rec.statut = StatutReclamation.REJETEE
        else:
            if rec.statut == StatutReclamation.A_ETUDIER:
                rec.statut = StatutReclamation.VALIDEE
            velo_statement = select(Velo).where(Velo.id == rec.velo_id)
            velo_result = await session.execute(velo_statement)
            velo = velo_result.scalar_one_or_none()
            if velo:
                velo.statut = StatutVelo.EN_REPARATION

    await session.commit()
    await session.refresh(reparation)
    return reparation


async def get_all(session: AsyncSession):
    statement = select(Reparation)
    result = await session.execute(statement)
    return result.scalars().all()


async def get_by_id(session: AsyncSession, obj_id: UUID):
    statement = select(Reparation).where(Reparation.id == obj_id)
    result = await session.execute(statement)
    return result.scalar_one_or_none()


async def get_by_technicien(session: AsyncSession, technicien_id: UUID):
    statement = select(Reparation).where(Reparation.technicien_id == technicien_id)
    result = await session.execute(statement)
    return result.scalars().all()


async def get_by_reclamation(session: AsyncSession, reclamation_id: UUID):
    statement = select(Reparation).where(Reparation.reclamation_id == reclamation_id)
    result = await session.execute(statement)
    return result.scalars().all()


async def update(
    session: AsyncSession,
    reparation: Reparation,
    data: ReparationUpdate
):
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(reparation, key, value)

    # Si terminée, définir la date de fin et remettre le vélo DISPONIBLE
    if reparation.statut == StatutReparation.TERMINEE:
        if reparation.date_fin is None:
            reparation.date_fin = datetime.now(timezone.utc)

        rec_statement = select(Reclamation).where(Reclamation.id == reparation.reclamation_id)
        rec_result = await session.execute(rec_statement)
        rec = rec_result.scalar_one_or_none()
        if rec:
            velo_statement = select(Velo).where(Velo.id == rec.velo_id)
            velo_result = await session.execute(velo_statement)
            velo = velo_result.scalar_one_or_none()
            if velo and velo.statut == StatutVelo.EN_REPARATION:
                velo.statut = StatutVelo.DISPONIBLE

    await session.commit()
    await session.refresh(reparation)
    return reparation


async def delete(session: AsyncSession, reparation: Reparation):
    await session.delete(reparation)
    await session.commit()
