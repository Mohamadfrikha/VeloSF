from datetime import datetime, timezone
import pytest
from src.services import (
    transfert_velo_service,
    velo_service,
    station_service,
    type_velo_service,
    mission_service,
    camion_service,
    itineraire_service,
    utilisateur_service
)
from src.schemas.transfert_velo_schema import TransfertVeloCreate
from src.schemas.station_schema import StationCreate
from src.schemas.velo_schema import VeloCreate
from src.schemas.type_velo_schema import TypeVeloCreate
from src.schemas.mission_schema import MissionCreate
from src.schemas.camion_schema import CamionCreate
from src.schemas.itineraire_schema import ItineraireCreate
from src.schemas.utilisateur_schema import UtilisateurCreate
from src.models.velo import StatutVelo


@pytest.mark.asyncio
async def test_transfert_velo_lifecycle(session):
    # Setup
    st1 = await station_service.create_station(
        session, StationCreate(nom="Station Depart T", adresse="Adr 1", latitude=34.0, longitude=10.0, capacite=10)
    )
    st2 = await station_service.create_station(
        session, StationCreate(nom="Station Arrivee T", adresse="Adr 2", latitude=34.1, longitude=10.1, capacite=10)
    )
    tv = await type_velo_service.create(session, TypeVeloCreate(nom="Type Trans"))
    velo = await velo_service.ajouter_velo(
        session,
        VeloCreate(
            numero_serie="VELO-TRANS-001",
            couleur="Gris",
            statut=StatutVelo.DISPONIBLE,
            date_acquisition=datetime.now(timezone.utc),
            type_velo_id=tv.id,
            station_id=st1.id
        )
    )
    user = await utilisateur_service.create(
        session, UtilisateurCreate(keycloak_id="usr-t-001", nom_complet="User T", email="usr.t@velosf.tn")
    )
    camion = await camion_service.create(session, CamionCreate(immatriculation="999 TUN 999", capacite=10))
    itin = await itineraire_service.create(
        session, ItineraireCreate(nom="Circuit T", date_prevue=datetime.now(timezone.utc), responsable_id=user.id)
    )
    mission = await mission_service.create(
        session,
        MissionCreate(titre="Mission T", technicien_id=user.id, camion_id=camion.id, itineraire_id=itin.id)
    )

    data = TransfertVeloCreate(
        velo_id=velo.id,
        station_depart_id=st1.id,
        station_arrivee_id=st2.id,
        mission_id=mission.id
    )
    transfert = await transfert_velo_service.create(session, data)
    assert transfert.id is not None
    assert transfert.velo_id == velo.id

    # Verify bike station is updated to station_arrivee_id
    v = await velo_service.get_velo_by_id(session, velo.id)
    assert v.station_id == st2.id

    # Get by mission
    by_mis = await transfert_velo_service.get_by_mission(session, mission.id)
    assert len(by_mis) == 1
