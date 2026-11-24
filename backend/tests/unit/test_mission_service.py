from datetime import datetime, timezone, timedelta
import pytest
from src.services import (
    mission_service,
    utilisateur_service,
    camion_service,
    itineraire_service,
    station_service
)
from src.schemas.mission_schema import MissionCreate, MissionUpdate, EtapeMissionBase
from src.schemas.utilisateur_schema import UtilisateurCreate
from src.schemas.camion_schema import CamionCreate
from src.schemas.itineraire_schema import ItineraireCreate
from src.schemas.station_schema import StationCreate
from src.models.mission import StatutMission
from src.models.etape_mission import TypeEtape


@pytest.mark.asyncio
async def test_mission_and_etapes(session):
    # Setup
    tech = await utilisateur_service.create(
        session, UtilisateurCreate(keycloak_id="tech-mis-001", nom_complet="Ali Tech", email="ali.tech@velosf.tn")
    )
    camion = await camion_service.create(
        session, CamionCreate(immatriculation="555 TUN 555", capacite=8)
    )
    itin = await itineraire_service.create(
        session, ItineraireCreate(nom="Circuit 1", date_prevue=datetime.now(timezone.utc), responsable_id=tech.id)
    )
    st = await station_service.create_station(
        session, StationCreate(nom="Station Mis", adresse="Adr", latitude=34.0, longitude=10.0, capacite=10)
    )

    data = MissionCreate(
        titre="Transfert 5 vélos",
        description="Redistribution matinale",
        statut=StatutMission.EN_ATTENTE,
        technicien_id=tech.id,
        camion_id=camion.id,
        itineraire_id=itin.id,
        etapes=[
            EtapeMissionBase(ordre=1, type_etape=TypeEtape.COLLECTE, station_id=st.id, nombre_velos=5)
        ]
    )
    mission = await mission_service.create(session, data)
    assert mission.id is not None
    assert mission.titre == "Transfert 5 vélos"

    # Get by technicien (US18)
    tech_missions = await mission_service.get_by_technicien(session, tech.id)
    assert len(tech_missions) == 1

    # Check etapes
    etapes = await mission_service.get_etapes_by_mission(session, mission.id)
    assert len(etapes) == 1
    assert etapes[0].type_etape == TypeEtape.COLLECTE

    # Update to EN_COURS
    up = MissionUpdate(statut=StatutMission.EN_COURS)
    updated = await mission_service.update(session, mission, up)
    assert updated.statut == StatutMission.EN_COURS
    assert updated.date_debut is not None
