import pytest
from src.services import reclamation_service, velo_service, station_service, type_velo_service, utilisateur_service
from src.schemas.reclamation_schema import ReclamationCreate, ReclamationUpdate
from src.schemas.velo_schema import VeloCreate
from src.schemas.station_schema import StationCreate
from src.schemas.type_velo_schema import TypeVeloCreate
from src.schemas.utilisateur_schema import UtilisateurCreate
from src.models.velo import StatutVelo
from datetime import datetime, timezone


@pytest.mark.asyncio
async def test_reclamation_crud(session):
    # Setup dependent entities
    station = await station_service.create_station(
        session,
        StationCreate(nom="Station Test", adresse="Adresse Test", latitude=34.0, longitude=10.0, capacite=10)
    )
    t_velo = await type_velo_service.create(
        session,
        TypeVeloCreate(nom="Type Test")
    )
    velo = await velo_service.ajouter_velo(
        session,
        VeloCreate(
            numero_serie="VELO-REC-001",
            couleur="Noir",
            statut=StatutVelo.DISPONIBLE,
            date_acquisition=datetime.now(timezone.utc),
            type_velo_id=t_velo.id,
            station_id=station.id
        )
    )
    tech = await utilisateur_service.create(
        session,
        UtilisateurCreate(
            keycloak_id="tech-001",
            nom_complet="Sami Technicien",
            email="sami@velosf.tn"
        )
    )

    data = ReclamationCreate(
        diagnostic="Pneu arrière crevé et chaîne déraillée",
        velo_id=velo.id,
        technicien_id=tech.id
    )
    rec = await reclamation_service.create(session, data)
    assert rec.id is not None
    assert rec.diagnostic == "Pneu arrière crevé et chaîne déraillée"

    # Verify bike status transitioned to EN_PANNE
    v = await velo_service.get_velo_by_id(session, velo.id)
    assert v.statut == StatutVelo.EN_PANNE

    # Get all and by technicien
    all_rec = await reclamation_service.get_all(session)
    assert len(all_rec) == 1

    by_tech = await reclamation_service.get_by_technicien(session, tech.id)
    assert len(by_tech) == 1

    # Update
    up = ReclamationUpdate(diagnostic="Diagnostic mis à jour : chaîne réparable")
    updated = await reclamation_service.update(session, rec, up)
    assert updated.diagnostic == "Diagnostic mis à jour : chaîne réparable"

    # Delete
    await reclamation_service.delete(session, updated)
    assert await reclamation_service.get_by_id(session, rec.id) is None
