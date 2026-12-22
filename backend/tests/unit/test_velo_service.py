from datetime import datetime, timezone
import pytest
from fastapi import HTTPException
from src.services import velo_service, station_service, type_velo_service, fournisseur_service
from src.schemas.velo_schema import VeloCreate, VeloUpdate
from src.schemas.station_schema import StationCreate
from src.schemas.type_velo_schema import TypeVeloCreate
from src.schemas.fournisseur_schema import FournisseurCreate
from src.models.velo import StatutVelo


@pytest.mark.asyncio
async def test_velo_crud(session):
    # Setup dependent entities
    station = await station_service.create_station(
        session,
        StationCreate(nom="Station Gare", adresse="Gare de Sfax", latitude=34.738, longitude=10.761, capacite=15)
    )
    t_velo = await type_velo_service.create(
        session,
        TypeVeloCreate(nom="Classique Urbain", description="Vélo de ville")
    )
    fournisseur = await fournisseur_service.ajouter_fournisseur(
        session,
        FournisseurCreate(nom="Bike Pro", email="pro@bike.tn", telephone="74000111", adresse="Sfax")
    )

    data = VeloCreate(
        numero_serie="VELO-TEST-001",
        couleur="Bleu",
        statut=StatutVelo.DISPONIBLE,
        date_acquisition=datetime.now(timezone.utc),
        type_velo_id=t_velo.id,
        fournisseur_id=fournisseur.id,
        station_id=station.id
    )

    velo = await velo_service.ajouter_velo(session, data)
    assert velo.id is not None
    assert velo.numero_serie == "VELO-TEST-001"
    assert velo.statut == StatutVelo.DISPONIBLE

    # Get all
    all_v = await velo_service.get_velos(session)
    assert len(all_v) == 1

    # Get by id
    v = await velo_service.get_velo_by_id(session, velo.id)
    assert v is not None
    assert v.couleur == "Bleu"

    # Update
    up = VeloUpdate(couleur="Rouge", statut=StatutVelo.LOUE)
    updated = await velo_service.modifier_velo(session, v, up)
    assert updated.couleur == "Rouge"
    assert updated.statut == StatutVelo.LOUE

    # Delete
    await velo_service.supprimer_velo(session, updated)
    assert await velo_service.get_velo_by_id(session, velo.id) is None


@pytest.mark.asyncio
async def test_velo_respects_station_capacity(session):
    station_full = await station_service.create_station(
        session,
        StationCreate(nom="Petite Station", adresse="Rue Capacité", latitude=34.74, longitude=10.76, capacite=1)
    )
    station_other = await station_service.create_station(
        session,
        StationCreate(nom="Autre Station", adresse="Rue Autre", latitude=34.75, longitude=10.77, capacite=2)
    )
    t_velo = await type_velo_service.create(
        session,
        TypeVeloCreate(nom="Ville", description="Standard")
    )

    v1 = await velo_service.ajouter_velo(
        session,
        VeloCreate(
            numero_serie="VELO-CAP-001",
            couleur="Vert",
            statut=StatutVelo.DISPONIBLE,
            date_acquisition=datetime.now(timezone.utc),
            type_velo_id=t_velo.id,
            station_id=station_full.id,
        )
    )

    # Adding a second bike to the full station must fail
    with pytest.raises(HTTPException) as exc:
        await velo_service.ajouter_velo(
            session,
            VeloCreate(
                numero_serie="VELO-CAP-002",
                couleur="Bleu",
                statut=StatutVelo.DISPONIBLE,
                date_acquisition=datetime.now(timezone.utc),
                type_velo_id=t_velo.id,
                station_id=station_full.id,
            )
        )
    assert exc.value.status_code == 409

    # Updating the bike already docked at the full station still works
    v1_updated = await velo_service.modifier_velo(session, v1, VeloUpdate(couleur="Jaune"))
    assert v1_updated.couleur == "Jaune"

    # Adding a bike to another station succeeds, then moving it to the full station fails
    v2 = await velo_service.ajouter_velo(
        session,
        VeloCreate(
            numero_serie="VELO-CAP-003",
            couleur="Noir",
            statut=StatutVelo.DISPONIBLE,
            date_acquisition=datetime.now(timezone.utc),
            type_velo_id=t_velo.id,
            station_id=station_other.id,
        )
    )
    with pytest.raises(HTTPException) as move_exc:
        await velo_service.modifier_velo(session, v2, VeloUpdate(station_id=station_full.id))
    assert move_exc.value.status_code == 409

    # Once v1 is retired, the dock frees up and a new bike can be added
    await velo_service.modifier_velo(session, v1_updated, VeloUpdate(statut=StatutVelo.RETIRE, station_id=None))
    v3 = await velo_service.ajouter_velo(
        session,
        VeloCreate(
            numero_serie="VELO-CAP-004",
            couleur="Blanc",
            statut=StatutVelo.DISPONIBLE,
            date_acquisition=datetime.now(timezone.utc),
            type_velo_id=t_velo.id,
            station_id=station_full.id,
        )
    )
    assert v3.station_id == station_full.id
