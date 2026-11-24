import pytest
from datetime import datetime, timezone
from src.services import (
    location_service,
    station_service,
    velo_service,
    type_velo_service,
    carte_abonnement_service,
    utilisateur_service
)
from src.schemas.location_schema import LocationCreate, LocationUpdate
from src.schemas.station_schema import StationCreate
from src.schemas.velo_schema import VeloCreate
from src.schemas.type_velo_schema import TypeVeloCreate
from src.schemas.carte_abonnement_schema import DemandeCarteTemporaire
from src.models.velo import StatutVelo
from src.models.location import StatutLocation


@pytest.mark.asyncio
async def test_location_and_restitution(session):
    # Setup
    st1 = await station_service.create_station(
        session, StationCreate(nom="Station Depart", adresse="Adr 1", latitude=34.0, longitude=10.0, capacite=10)
    )
    st2 = await station_service.create_station(
        session, StationCreate(nom="Station Arrivee", adresse="Adr 2", latitude=34.1, longitude=10.1, capacite=10)
    )
    tv = await type_velo_service.create(session, TypeVeloCreate(nom="Type Loc"))
    velo = await velo_service.ajouter_velo(
        session,
        VeloCreate(
            numero_serie="VELO-LOC-001",
            couleur="Bleu",
            statut=StatutVelo.DISPONIBLE,
            date_acquisition=datetime.now(timezone.utc),
            type_velo_id=tv.id,
            station_id=st1.id
        )
    )
    carte = await carte_abonnement_service.demander_carte_temporaire(
        session,
        DemandeCarteTemporaire(nom_complet="Ali Loc", email="ali.loc@test.tn", telephone="20111222")
    )

    # 1. Create Location
    loc_data = LocationCreate(
        velo_id=velo.id,
        carte_id=carte.id,
        station_depart_id=st1.id
    )
    location = await location_service.create(session, loc_data)
    assert location.id is not None
    assert location.statut == StatutLocation.EN_COURS

    # Check velo status updated to LOUE and removed from station
    v = await velo_service.get_velo_by_id(session, velo.id)
    assert v.statut == StatutVelo.LOUE
    assert v.station_id is None

    # 2. Return bike
    returned_loc, garantie = await location_service.retourner_velo(session, location, st2.id)
    assert returned_loc.statut == StatutLocation.TERMINEE
    assert returned_loc.station_arrivee_id == st2.id
    assert garantie is not None

    # Check velo status updated to DISPONIBLE at new station
    v_after = await velo_service.get_velo_by_id(session, velo.id)
    assert v_after.statut == StatutVelo.DISPONIBLE
    assert v_after.station_id == st2.id

    # 3. Mouvements query (US15)
    locations, departs, arrivees = await location_service.get_mouvements(session, station_id=st1.id)
    assert departs == 1
