from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.schemas.mission_schema import (
    MissionCreate,
    MissionUpdate,
    MissionRead,
    EtapeMissionBase,
    EtapeMissionRead
)
from src.services import mission_service
from src.services import utilisateur_service, camion_service, itineraire_service, station_service


async def create_controller(data: MissionCreate, session: AsyncSession):
    # Vérifier que le technicien existe
    technicien = await utilisateur_service.get_by_id(session, data.technicien_id)
    if technicien is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Technicien introuvable"
        )

    # Vérifier que l'itinéraire existe
    itineraire = await itineraire_service.get_by_id(session, data.itineraire_id)
    if itineraire is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Itinéraire introuvable"
        )

    camion_id = data.camion_id or itineraire.camion_id
    if camion_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Aucun camion n'est associé à cet itinéraire"
        )

    # Vérifier que le camion existe
    camion = await camion_service.get_by_id(session, camion_id)
    if camion is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Camion introuvable"
        )

    etapes_to_create = data.etapes
    if etapes_to_create is None:
        itin_etapes = await itineraire_service.get_etapes_by_itineraire(session, itineraire.id)
        etapes_to_create = [
            EtapeMissionBase(
                ordre=e.ordre,
                type_etape=e.type_etape,
                description=e.description,
                nombre_velos=e.nombre_velos,
                station_id=e.station_id,
            )
            for e in itin_etapes
        ]

    # Vérifier les stations des étapes si fournies
    if etapes_to_create:
        for etape in etapes_to_create:
            st = await station_service.get_station_by_id(session, etape.station_id)
            if st is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Station {etape.station_id} introuvable pour l'étape"
                )

    resolved_data = data.model_copy(update={"camion_id": camion_id, "etapes": etapes_to_create})
    mission = await mission_service.create(session, resolved_data)
    etapes = await mission_service.get_etapes_by_mission(session, mission.id)
    read_obj = MissionRead.model_validate(mission)
    read_obj.etapes = [EtapeMissionRead.model_validate(e) for e in etapes]
    return read_obj


async def get_all_controller(session: AsyncSession, technicien_id: UUID | None = None):
    if technicien_id:
        missions = await mission_service.get_by_technicien(session, technicien_id)
    else:
        missions = await mission_service.get_all(session)

    results = []
    for m in missions:
        etapes = await mission_service.get_etapes_by_mission(session, m.id)
        m_read = MissionRead.model_validate(m)
        m_read.etapes = [EtapeMissionRead.model_validate(e) for e in etapes]
        results.append(m_read)

    return results


async def get_controller(obj_id: UUID, session: AsyncSession):
    mission = await mission_service.get_by_id(session, obj_id)
    if mission is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mission introuvable"
        )

    etapes = await mission_service.get_etapes_by_mission(session, mission.id)
    read_obj = MissionRead.model_validate(mission)
    read_obj.etapes = [EtapeMissionRead.model_validate(e) for e in etapes]
    return read_obj


async def update_controller(obj_id: UUID, data: MissionUpdate, session: AsyncSession):
    mission = await mission_service.get_by_id(session, obj_id)
    if mission is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mission introuvable"
        )

    if data.technicien_id:
        tech = await utilisateur_service.get_by_id(session, data.technicien_id)
        if tech is None:
            raise HTTPException(status_code=404, detail="Technicien introuvable")

    if data.camion_id:
        cam = await camion_service.get_by_id(session, data.camion_id)
        if cam is None:
            raise HTTPException(status_code=404, detail="Camion introuvable")

    if data.itineraire_id:
        it = await itineraire_service.get_by_id(session, data.itineraire_id)
        if it is None:
            raise HTTPException(status_code=404, detail="Itinéraire introuvable")

    updated = await mission_service.update(session, mission, data)
    etapes = await mission_service.get_etapes_by_mission(session, updated.id)
    read_obj = MissionRead.model_validate(updated)
    read_obj.etapes = [EtapeMissionRead.model_validate(e) for e in etapes]
    return read_obj


async def delete_controller(obj_id: UUID, session: AsyncSession):
    mission = await mission_service.get_by_id(session, obj_id)
    if mission is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mission introuvable"
        )
    await mission_service.delete(session, mission)
    return {"message": "Mission supprimée avec succès"}


async def add_etape_controller(mission_id: UUID, data: EtapeMissionBase, session: AsyncSession):
    mission = await mission_service.get_by_id(session, mission_id)
    if mission is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mission introuvable"
        )

    st = await station_service.get_station_by_id(session, data.station_id)
    if st is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Station introuvable"
        )

    return await mission_service.add_etape(session, mission_id, data)


async def get_etapes_controller(mission_id: UUID, session: AsyncSession):
    mission = await mission_service.get_by_id(session, mission_id)
    if mission is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mission introuvable"
        )
    return await mission_service.get_etapes_by_mission(session, mission_id)
