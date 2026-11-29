from uuid import UUID
from datetime import datetime
from typing import Any
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.config.database import get_session
from src.controllers import location_controller
from src.core.access import ensure_carte_access, ensure_location_access
from src.core.auth import get_current_db_user, get_current_user, require_roles
from src.services import carte_abonnement_service, location_service
from src.schemas.location_schema import (
    LocationCreate,
    LocationUpdate,
    LocationRead,
    LocationRetour,
    LocationRetourResponse
)


router = APIRouter(
    prefix="/api/locations",
    tags=["Locations"]
)


# Créer une location : ABONNE, UTILISATEUR_OCCASIONNEL, RESPONSABLE ou ADMIN
@router.post(
    "/",
    response_model=LocationRead,
    status_code=status.HTTP_201_CREATED
)
async def create(
    data: LocationCreate,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(
        require_roles("ABONNE", "UTILISATEUR_OCCASIONNEL", "RESPONSABLE", "ADMIN")
    )
):
    # Un abonné / occasionnel ne peut louer qu'avec sa propre carte
    carte = await carte_abonnement_service.get_by_id(session, data.carte_id)
    await ensure_carte_access(session, current_user, carte)
    return await location_controller.create_controller(data, session)


# Mes locations (abonné / occasionnel connecté)
@router.get("/mes-locations", response_model=list[LocationRead])
async def get_mes_locations(
    session: AsyncSession = Depends(get_session),
    db_user=Depends(get_current_db_user),
):
    return await location_service.get_by_utilisateur(session, db_user.id)


# Consulter les mouvements de location des stations (US15 - RESPONSABLE, ADMIN)
@router.get(
    "/mouvements",
    response_model=Any
)
async def get_mouvements(
    station_id: UUID | None = Query(default=None),
    date_debut: datetime | None = Query(default=None),
    date_fin: datetime | None = Query(default=None),
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await location_controller.get_mouvements_controller(
        session, station_id, date_debut, date_fin
    )


# Récupérer toutes les locations : ADMIN ou RESPONSABLE ou TECHNICIEN
@router.get("", response_model=list[LocationRead], include_in_schema=False)
@router.get("/", response_model=list[LocationRead])
async def get_all(
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(
        require_roles("ADMIN", "RESPONSABLE", "TECHNICIEN")
    )
):
    return await location_controller.get_all_controller(session)


# Récupérer une location par ID
@router.get("/{obj_id}", response_model=LocationRead)
async def get(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(get_current_user)
):
    location = await location_controller.get_controller(obj_id, session)
    await ensure_location_access(session, current_user, location)
    return location


# Modifier une location : ADMIN ou RESPONSABLE
@router.put("/{obj_id}", response_model=LocationRead)
async def update(
    obj_id: UUID,
    data: LocationUpdate,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(
        require_roles("ADMIN", "RESPONSABLE")
    )
):
    return await location_controller.update_controller(
        obj_id, data, session
    )


# Retourner un vélo : ABONNE, UTILISATEUR_OCCASIONNEL, RESPONSABLE, ADMIN, TECHNICIEN
@router.patch("/{obj_id}/retour", response_model=LocationRetourResponse)
async def retourner_velo(
    obj_id: UUID,
    data: LocationRetour,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(
        require_roles("ABONNE", "UTILISATEUR_OCCASIONNEL", "RESPONSABLE", "ADMIN", "TECHNICIEN")
    )
):
    location = await location_controller.get_controller(obj_id, session)
    await ensure_location_access(session, current_user, location)
    return await location_controller.retourner_velo_controller(
        obj_id,
        data.station_arrivee_id,
        session
    )


# Supprimer une location : ADMIN uniquement
@router.delete("/{obj_id}")
async def delete(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    current_user: dict = Depends(
        require_roles("ADMIN")
    )
):
    return await location_controller.delete_controller(obj_id, session)
