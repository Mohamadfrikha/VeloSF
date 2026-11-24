from datetime import datetime, timezone, timedelta
import pytest
from src.services import itineraire_service, utilisateur_service
from src.schemas.itineraire_schema import ItineraireCreate, ItineraireUpdate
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
