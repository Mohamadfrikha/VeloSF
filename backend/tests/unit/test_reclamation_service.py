import pytest
from fastapi import HTTPException
from src.services import reclamation_service, reparation_service, velo_service, station_service, type_velo_service, utilisateur_service
from src.schemas.reclamation_schema import ReclamationCreate, ReclamationUpdate
from src.schemas.reparation_schema import ReparationCreate, ReparationUpdate
from src.schemas.velo_schema import VeloCreate
from src.schemas.station_schema import StationCreate
from src.schemas.type_velo_schema import TypeVeloCreate
from src.schemas.utilisateur_schema import UtilisateurCreate
from src.models.reclamation import StatutReclamation
from src.models.reparation import StatutReparation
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

    # Update diagnostic & status
    up = ReclamationUpdate(diagnostic="Diagnostic mis à jour : chaîne réparable", statut=StatutReclamation.VALIDEE)
    updated = await reclamation_service.update(session, rec, up)
    assert updated.diagnostic == "Diagnostic mis à jour : chaîne réparable"
    assert updated.statut == StatutReclamation.VALIDEE

    # Reject restores bike status to DISPONIBLE
    rejected = await reclamation_service.update(session, updated, ReclamationUpdate(statut=StatutReclamation.REJETEE))
    assert rejected.statut == StatutReclamation.REJETEE
    assert (await velo_service.get_velo_by_id(session, velo.id)).statut == StatutVelo.DISPONIBLE

    # Delete
    await reclamation_service.delete(session, rejected)
    assert await reclamation_service.get_by_id(session, rec.id) is None


@pytest.mark.asyncio
async def test_no_duplicate_reclamation_without_completed_reparation(session):
    station = await station_service.create_station(
        session,
        StationCreate(nom="Station Dup", adresse="Adresse Dup", latitude=34.0, longitude=10.0, capacite=10),
    )
    t_velo = await type_velo_service.create(session, TypeVeloCreate(nom="Type Dup"))
    velo = await velo_service.ajouter_velo(
        session,
        VeloCreate(
            numero_serie="VELO-DUP-001",
            couleur="Bleu",
            statut=StatutVelo.DISPONIBLE,
            date_acquisition=datetime.now(timezone.utc),
            type_velo_id=t_velo.id,
            station_id=station.id,
        ),
    )
    tech = await utilisateur_service.create(
        session,
        UtilisateurCreate(keycloak_id="tech-dup", nom_complet="Tech Dup", email="techdup@velosf.tn"),
    )

    rec1 = await reclamation_service.create(
        session,
        ReclamationCreate(diagnostic="Frein cassé avant", velo_id=velo.id, technicien_id=tech.id),
    )

    # Deuxième réclamation sur le même vélo sans réparation -> refusée (409)
    with pytest.raises(HTTPException) as exc1:
        await reclamation_service.create(
            session,
            ReclamationCreate(diagnostic="Deuxième réclamation", velo_id=velo.id, technicien_id=tech.id),
        )
    assert exc1.value.status_code == 409

    # Réparation planifiée (EN_ATTENTE) mais non terminée -> toujours refusée (409)
    rep = await reparation_service.create(
        session,
        ReparationCreate(
            description="Réparation frein",
            reclamation_id=rec1.id,
            technicien_id=tech.id,
            statut=StatutReparation.EN_ATTENTE,
        ),
    )
    with pytest.raises(HTTPException) as exc2:
        await reclamation_service.create(
            session,
            ReclamationCreate(diagnostic="Troisième réclamation", velo_id=velo.id, technicien_id=tech.id),
        )
    assert exc2.value.status_code == 409

    # Une fois la réparation terminée, une nouvelle réclamation est autorisée
    await reparation_service.update(session, rep, ReparationUpdate(statut=StatutReparation.TERMINEE))
    rec2 = await reclamation_service.create(
        session,
        ReclamationCreate(diagnostic="Nouvelle panne ultérieure", velo_id=velo.id, technicien_id=tech.id),
    )
    assert rec2.id != rec1.id
