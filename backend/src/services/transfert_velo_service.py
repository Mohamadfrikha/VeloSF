from datetime import datetime, timezone
from uuid import UUID
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.transfert_velo import TransfertVelo
from src.models.velo import Velo
from src.schemas.transfert_velo_schema import TransfertVeloCreate


async def create(session: AsyncSession, data: TransfertVeloCreate):
    transfert = TransfertVelo(**data.model_dump())
    if transfert.date_transfert is None:
        transfert.date_transfert = datetime.now(timezone.utc)

    session.add(transfert)

    # Déplacer le vélo vers la station d'arrivée
    velo_statement = select(Velo).where(Velo.id == data.velo_id)
    velo_result = await session.execute(velo_statement)
    velo = velo_result.scalar_one_or_none()
    if velo:
        velo.station_id = data.station_arrivee_id

    await session.commit()
    await session.refresh(transfert)
    return transfert


async def get_all(session: AsyncSession):
    statement = select(TransfertVelo)
    result = await session.execute(statement)
    return result.scalars().all()


async def get_by_id(session: AsyncSession, obj_id: UUID):
    statement = select(TransfertVelo).where(TransfertVelo.id == obj_id)
    result = await session.execute(statement)
    return result.scalar_one_or_none()


async def get_by_mission(session: AsyncSession, mission_id: UUID):
    statement = select(TransfertVelo).where(TransfertVelo.mission_id == mission_id)
    result = await session.execute(statement)
    return result.scalars().all()


async def delete(session: AsyncSession, transfert: TransfertVelo):
    await session.delete(transfert)
    await session.commit()
