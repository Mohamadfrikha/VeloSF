from uuid import UUID
from datetime import datetime
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from src.services import location_service
from src.services import velo_service, station_service, carte_abonnement_service
from src.models.velo import Velo, StatutVelo
from src.models.carte_abonnement import StatutCarte
from src.models.location import StatutLocation
from src.schemas.location_schema import (
    LocationCreate,
    LocationUpdate,
    LocationRead,
    LocationRetourResponse,
    MouvementsStationSummary
)


# Créer une location
async def create_controller(
    data: LocationCreate,
    session: AsyncSession
):
    # Vérifier que le vélo existe
    velo = await velo_service.get_velo_by_id(session, data.velo_id)
    if velo is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vélo introuvable"
        )

    # Vérifier que le vélo est disponible
    if velo.statut != StatutVelo.DISPONIBLE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Le vélo n'est pas disponible (statut actuel : {velo.statut})"
        )

    # Vérifier la station de départ
    station = await station_service.get_station_by_id(session, data.station_depart_id)
    if station is None or not station.est_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Station de départ invalide ou inactive"
        )

    # Vérifier que le vélo est bien à la station de départ
    if velo.station_id != data.station_depart_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Le vélo ne se trouve pas dans la station de départ indiquée"
        )

    # Vérifier la carte d'abonnement / temporaire
    carte = await carte_abonnement_service.get_by_id(session, data.carte_id)
    if carte is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Carte d'abonnement introuvable"
        )

    if carte.statut != StatutCarte.ACTIVE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"La carte n'est pas active (statut : {carte.statut})"
        )

    return await location_service.create(session, data)


# Récupérer toutes les locations
async def get_all_controller(session: AsyncSession):
    return await location_service.get_all(session)


# Récupérer une location par ID
async def get_controller(
    obj_id: UUID,
    session: AsyncSession
):
    obj = await location_service.get_by_id(session, obj_id)

    if obj is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Location introuvable"
        )

    return obj


# Modifier une location
async def update_controller(
    obj_id: UUID,
    data: LocationUpdate,
    session: AsyncSession
):
    obj = await get_controller(obj_id, session)
    return await location_service.update(session, obj, data)


# Retourner un vélo
async def retourner_velo_controller(
    obj_id: UUID,
    station_arrivee_id: UUID,
    session: AsyncSession
):
    obj = await get_controller(obj_id, session)

    if obj.statut != StatutLocation.EN_COURS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cette location n'est pas en cours"
        )

    # Vérifier la station d'arrivée
    station_arrivee = await station_service.get_station_by_id(session, station_arrivee_id)
    if station_arrivee is None or not station_arrivee.est_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Station d'arrivée introuvable ou inactive"
        )

    # Vérifier la capacité de la station d'arrivée
    velos_count_stmt = select(func.count(Velo.id)).where(Velo.station_id == station_arrivee_id)
    count_res = await session.execute(velos_count_stmt)
    velos_actuels = count_res.scalar_one()

    if velos_actuels >= station_arrivee.capacite:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La station d'arrivée est pleine, veuillez choisir une station voisine"
        )

    location, garantie = await location_service.retourner_velo(
        session,
        obj,
        station_arrivee_id
    )

    msg = "Vélo restitué avec succès."
    if garantie:
        msg += f" Garantie de {garantie} DT remboursée."

    return LocationRetourResponse(
        location=LocationRead.model_validate(location),
        message=msg,
        garantie_remboursee=garantie
    )


# Consulter les mouvements de location (US15)
async def get_mouvements_controller(
    session: AsyncSession,
    station_id: UUID | None = None,
    date_debut: datetime | None = None,
    date_fin: datetime | None = None
):
    locations, departs, arrivees = await location_service.get_mouvements(
        session, station_id, date_debut, date_fin
    )

    if station_id:
        return MouvementsStationSummary(
            station_id=station_id,
            total_departs=departs,
            total_arrivees=arrivees,
            locations=[LocationRead.model_validate(loc) for loc in locations]
        )

    return [LocationRead.model_validate(loc) for loc in locations]


# Supprimer une location
async def delete_controller(
    obj_id: UUID,
    session: AsyncSession
):
    obj = await get_controller(obj_id, session)
    await location_service.delete(session, obj)
    return {"message": "Location supprimée avec succès"}
