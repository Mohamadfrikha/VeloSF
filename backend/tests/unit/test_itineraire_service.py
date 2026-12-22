from datetime import datetime, timezone, timedelta
import pytest
from src.models.etape_mission import TypeEtape
from src.services import camion_service, itineraire_service, station_service, utilisateur_service
from src.schemas.camion_schema import CamionCreate
from src.schemas.itineraire_schema import EtapeItineraireBase, ItineraireCreate, ItineraireUpdate
from src.schemas.station_schema import StationCreate
from src.schemas.utilisateur_schema import UtilisateurCreate


@pytest.mark.asyncio
async def test_itineraire_crud(session):
    resp = await utilisateur_service.create(
        session,
        UtilisateurCreate(keycloak_id="resp-it-001", nom_complet="Responsable Itin", email="resp.it@velosf.tn")
    )

    data = ItineraireCreate(
        nom="Circuit Centre-Gare",
        description="Circuit de rééquilibrage",
        date_prevue=datetime.now(timezone.utc) + timedelta(days=1),
        responsable_id=resp.id
    )
    itin = await itineraire_service.create(session, data)
    assert itin.id is not None
    assert itin.nom == "Circuit Centre-Gare"

    # Get all
    all_it = await itineraire_service.get_all(session)
    assert len(all_it) == 1

    # Update
    up = ItineraireUpdate(description="Description mise à jour")
    updated = await itineraire_service.update(session, itin, up)
    assert updated.description == "Description mise à jour"

    # Delete
    await itineraire_service.delete(session, updated)
    assert await itineraire_service.get_by_id(session, itin.id) is None


@pytest.mark.asyncio
async def test_itineraire_with_camion_and_ordered_stations(session):
    resp = await utilisateur_service.create(
        session,
        UtilisateurCreate(keycloak_id="resp-it-002", nom_complet="Resp Stations", email="resp.st@velosf.tn"),
    )
    camion = await camion_service.create(
        session,
        CamionCreate(immatriculation="100 TUN 2026", capacite=12, est_disponible=True),
    )
    s1 = await station_service.create_station(
        session,
        StationCreate(nom="Station Nord", adresse="Route de Tunis, Sfax", latitude=34.75, longitude=10.76, capacite=15),
    )
    s2 = await station_service.create_station(
        session,
        StationCreate(nom="Station Port", adresse="Port de Sfax, Tunisie", latitude=34.73, longitude=10.77, capacite=10),
    )

    itin = await itineraire_service.create(
        session,
        ItineraireCreate(
            nom="Circuit Nord → Port",
            date_prevue=datetime.now(timezone.utc) + timedelta(days=1),
            responsable_id=resp.id,
            camion_id=camion.id,
            etapes=[
                EtapeItineraireBase(ordre=2, station_id=s2.id, type_etape=TypeEtape.DEPOT, nombre_velos=4),
                EtapeItineraireBase(ordre=1, station_id=s1.id, type_etape=TypeEtape.COLLECTE, nombre_velos=4),
            ],
        ),
    )
    assert itin.camion_id == camion.id
    etapes = await itineraire_service.get_etapes_by_itineraire(session, itin.id)
    assert [e.station_id for e in etapes] == [s1.id, s2.id]
    assert [e.ordre for e in etapes] == [1, 2]

    # Mise à jour de l'ordre des stations
    await itineraire_service.update(
        session,
        itin,
        ItineraireUpdate(
            etapes=[
                EtapeItineraireBase(ordre=1, station_id=s2.id, type_etape=TypeEtape.COLLECTE, nombre_velos=3),
                EtapeItineraireBase(ordre=2, station_id=s1.id, type_etape=TypeEtape.DEPOT, nombre_velos=3),
            ]
        ),
    )
    updated_etapes = await itineraire_service.get_etapes_by_itineraire(session, itin.id)
    assert [e.station_id for e in updated_etapes] == [s2.id, s1.id]
