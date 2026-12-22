from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError

from src.schemas.itineraire_schema import (
    EtapeItineraireRead,
    ItineraireCreate,
    ItineraireRead,
    ItineraireUpdate,
)
from src.services import camion_service, itineraire_service, station_service, utilisateur_service


async def _validate_relations(session: AsyncSession, camion_id: UUID | None, etapes):
    if camion_id is not None:
        camion = await camion_service.get_by_id(session, camion_id)
        if camion is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Camion introuvable"
            )
    if etapes:
        for etape in etapes:
            station = await station_service.get_station_by_id(session, etape.station_id)
            if station is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Station {etape.station_id} introuvable pour l'étape"
                )


def _build_read(itineraire, etapes) -> ItineraireRead:
    read_obj = ItineraireRead.model_validate(itineraire)
    read_obj.etapes = [EtapeItineraireRead.model_validate(e) for e in etapes]
    return read_obj


async def create_controller(data: ItineraireCreate, session: AsyncSession):
    responsable = await utilisateur_service.get_by_id(session, data.responsable_id)
    if responsable is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Responsable introuvable"
        )
    await _validate_relations(session, data.camion_id, data.etapes)
    itineraire = await itineraire_service.create(session, data)
    etapes = await itineraire_service.get_etapes_by_itineraire(session, itineraire.id)
    return _build_read(itineraire, etapes)


async def get_all_controller(session: AsyncSession):
    itineraires = await itineraire_service.get_all(session)
    etapes_map = await itineraire_service.get_etapes_map(session, [i.id for i in itineraires])
    return [_build_read(i, etapes_map.get(i.id, [])) for i in itineraires]


async def get_controller(obj_id: UUID, session: AsyncSession):
    obj = await itineraire_service.get_by_id(session, obj_id)
    if obj is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Itinéraire introuvable"
        )
    etapes = await itineraire_service.get_etapes_by_itineraire(session, obj.id)
    return _build_read(obj, etapes)


async def update_controller(obj_id: UUID, data: ItineraireUpdate, session: AsyncSession):
    obj = await itineraire_service.get_by_id(session, obj_id)
    if obj is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Itinéraire introuvable"
        )

    if data.responsable_id is not None:
        responsable = await utilisateur_service.get_by_id(session, data.responsable_id)
        if responsable is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Responsable introuvable"
            )

    await _validate_relations(session, data.camion_id, data.etapes)
    updated = await itineraire_service.update(session, obj, data)
    etapes = await itineraire_service.get_etapes_by_itineraire(session, updated.id)
    return _build_read(updated, etapes)


async def delete_controller(obj_id: UUID, session: AsyncSession):
    obj = await itineraire_service.get_by_id(session, obj_id)
    if obj is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Itinéraire introuvable"
        )
    try:
        await itineraire_service.delete(session, obj)
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Impossible de supprimer cet itinéraire : il est associé à une mission."
        )
    return {"message": "Itinéraire supprimé avec succès"}
