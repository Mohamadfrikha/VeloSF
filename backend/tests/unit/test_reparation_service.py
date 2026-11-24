import pytest
from datetime import datetime, timezone
from src.services import reparation_service, reclamation_service, velo_service, station_service, type_velo_service, utilisateur_service
from src.schemas.reparation_schema import ReparationCreate, ReparationUpdate
from src.schemas.reclamation_schema import ReclamationCreate
from src.schemas.velo_schema import VeloCreate
from src.schemas.station_schema import StationCreate
from src.schemas.type_velo_schema import TypeVeloCreate
from src.schemas.utilisateur_schema import UtilisateurCreate
from src.models.velo import StatutVelo
from src.models.reparation import StatutReparation


@pytest.mark.asyncio
async def test_reparation_lifecycle(session):
    # Setup
    st = await station_service.create_station(
        session, StationCreate(nom="Station Test", adresse="Adr", latitude=34.0, longitude=10.0, capacite=10)
    )
    tv = await type_velo_service.create(session, TypeVeloCreate(nom="Type Test"))
    velo = await velo_service.ajouter_velo(
        session,
        VeloCreate(
            numero_serie="VELO-REP-001",
            couleur="Jaune",
            statut=StatutVelo.DISPONIBLE,
            date_acquisition=datetime.now(timezone.utc),
            type_velo_id=tv.id,
            station_id=st.id
        )
    )
    tech = await utilisateur_service.create(
        session, UtilisateurCreate(keycloak_id="tech-rep-001", nom_complet="Hedi Tech", email="hedi@velosf.tn")
    )
    rec = await reclamation_service.create(
        session, ReclamationCreate(diagnostic="Frein défectueux", velo_id=velo.id, technicien_id=tech.id)
    )

    # 1. Create reparation
    rep_data = ReparationCreate(
        description="Changement du câble de frein",
        cout=15.5,
        reclamation_id=rec.id,
        technicien_id=tech.id,
        statut=StatutReparation.EN_COURS
    )
    rep = await reparation_service.create(session, rep_data)
    assert rep.id is not None
    assert rep.statut == StatutReparation.EN_COURS

    # Bike should be in EN_REPARATION
    v = await velo_service.get_velo_by_id(session, velo.id)
    assert v.statut == StatutVelo.EN_REPARATION

    # 2. Update to TERMINEE
    up = ReparationUpdate(statut=StatutReparation.TERMINEE, cout=20.0)
    updated = await reparation_service.update(session, rep, up)
    assert updated.statut == StatutReparation.TERMINEE
    assert updated.date_fin is not None

    # Bike should return to DISPONIBLE
    v_after = await velo_service.get_velo_by_id(session, velo.id)
    assert v_after.statut == StatutVelo.DISPONIBLE
