from datetime import datetime, timezone
from uuid import UUID
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.mission import Mission, StatutMission
from src.models.etape_mission import EtapeMission
from src.schemas.mission_schema import (
    MissionCreate,
    MissionUpdate,
    EtapeMissionCreate,
    EtapeMissionBase
)


async def create(session: AsyncSession, data: MissionCreate):
    dump = data.model_dump(exclude={"etapes"})
    mission = Mission(**dump)
    session.add(mission)
    await session.flush()

    if data.etapes:
        for etape_data in data.etapes:
            etape = EtapeMission(
                **etape_data.model_dump(),
                mission_id=mission.id
            )
            session.add(etape)

    await session.commit()
    await session.refresh(mission)
    return mission


async def get_all(session: AsyncSession):
    statement = select(Mission)
    result = await session.execute(statement)
    return result.scalars().all()


async def get_by_id(session: AsyncSession, obj_id: UUID):
    statement = select(Mission).where(Mission.id == obj_id)
    result = await session.execute(statement)
    return result.scalar_one_or_none()


async def get_by_technicien(session: AsyncSession, technicien_id: UUID):
    statement = select(Mission).where(Mission.technicien_id == technicien_id)
    result = await session.execute(statement)
    return result.scalars().all()


async def update(session: AsyncSession, mission: Mission, data: MissionUpdate):
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(mission, key, value)

    if mission.statut == StatutMission.EN_COURS and mission.date_debut is None:
        mission.date_debut = datetime.now(timezone.utc)
    elif mission.statut == StatutMission.TERMINEE and mission.date_fin is None:
        mission.date_fin = datetime.now(timezone.utc)

    await session.commit()
    await session.refresh(mission)
    return mission


async def delete(session: AsyncSession, mission: Mission):
    # Supprimer d'abord les étapes
    etapes_stmt = select(EtapeMission).where(EtapeMission.mission_id == mission.id)
    etapes_res = await session.execute(etapes_stmt)
    for etape in etapes_res.scalars().all():
        await session.delete(etape)

    await session.delete(mission)
    await session.commit()


# Gestion des étapes de mission
async def add_etape(session: AsyncSession, mission_id: UUID, data: EtapeMissionBase):
    etape = EtapeMission(
        ordre=data.ordre,
        type_etape=data.type_etape,
        description=data.description,
        nombre_velos=data.nombre_velos,
        mission_id=mission_id,
        station_id=data.station_id
    )
    session.add(etape)
    await session.commit()
    await session.refresh(etape)
    return etape


async def get_etapes_by_mission(session: AsyncSession, mission_id: UUID):
    statement = select(EtapeMission).where(EtapeMission.mission_id == mission_id).order_by(EtapeMission.ordre)
    result = await session.execute(statement)
    return result.scalars().all()


async def delete_etape(session: AsyncSession, etape: EtapeMission):
    await session.delete(etape)
    await session.commit()
