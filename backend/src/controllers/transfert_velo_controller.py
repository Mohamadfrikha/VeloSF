from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from src.models.velo import Velo
from src.schemas.transfert_velo_schema import TransfertVeloCreate
from src.services import transfert_velo_service
from src.services import velo_service, station_service, mission_service


async def create_controller(data: TransfertVeloCreate, session: AsyncSession):
    # Vérifier que le vélo existe
    velo = await velo_service.get_velo_by_id(session, data.velo_id)
    if velo is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vélo introuvable"
        )

    # Vérifier que la station de départ existe
    st_dep = await station_service.get_station_by_id(session, data.station_depart_id)
    if st_dep is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Station de départ introuvable"
        )

    # Vérifier que la station d'arrivée existe
    st_arr = await station_service.get_station_by_id(session, data.station_arrivee_id)
    if st_arr is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Station d'arrivée introuvable"
        )

    # Vérifier la capacité de la station d'arrivée
    count_stmt = select(func.count(Velo.id)).where(Velo.station_id == data.station_arrivee_id)
    count_res = await session.execute(count_stmt)
    velos_actuels = count_res.scalar_one()
    if velos_actuels >= st_arr.capacite:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La station d'arrivée a atteint sa capacité maximale"
        )

    # Vérifier que la mission existe
    mission = await mission_service.get_by_id(session, data.mission_id)
    if mission is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mission introuvable"
        )

    return await transfert_velo_service.create(session, data)


async def get_all_controller(session: AsyncSession):
    return await transfert_velo_service.get_all(session)


async def get_controller(obj_id: UUID, session: AsyncSession):
    obj = await transfert_velo_service.get_by_id(session, obj_id)
    if obj is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transfert introuvable"
        )
    return obj


async def get_by_mission_controller(mission_id: UUID, session: AsyncSession):
    mission = await mission_service.get_by_id(session, mission_id)
    if mission is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mission introuvable"
        )
    return await transfert_velo_service.get_by_mission(session, mission_id)


async def delete_controller(obj_id: UUID, session: AsyncSession):
    obj = await get_controller(obj_id, session)
    await transfert_velo_service.delete(session, obj)
    return {"message": "Transfert supprimé avec succès"}
