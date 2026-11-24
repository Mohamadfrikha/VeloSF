import pytest
from src.services import carte_abonnement_service, utilisateur_service
from src.schemas.carte_abonnement_schema import CarteAbonnementCreate, DemandeCarteTemporaire, CarteAbonnementUpdate
from src.schemas.utilisateur_schema import UtilisateurCreate
from src.models.carte_abonnement import TypeCarte, StatutCarte


@pytest.mark.asyncio
async def test_carte_abonnement_crud(session):
    user = await utilisateur_service.create(
        session,
        UtilisateurCreate(keycloak_id="usr-card-001", nom_complet="Foued", email="foued@velosf.tn")
    )
    data = CarteAbonnementCreate(
        type_carte=TypeCarte.ABONNEMENT,
        utilisateur_id=user.id
    )
    carte = await carte_abonnement_service.create(session, data)
    assert carte.id is not None
    assert carte.numero_carte.startswith("CARD-AB-")
    assert carte.statut == StatutCarte.ACTIVE
    assert carte.date_fin is not None

    # Get by numero
    fetched = await carte_abonnement_service.get_by_numero(session, carte.numero_carte)
    assert fetched is not None
    assert fetched.id == carte.id

    # Update
    up = CarteAbonnementUpdate(statut=StatutCarte.BLOQUEE)
    updated = await carte_abonnement_service.update(session, carte, up)
    assert updated.statut == StatutCarte.BLOQUEE


@pytest.mark.asyncio
async def test_demande_carte_temporaire(session):
    data = DemandeCarteTemporaire(
        nom_complet="Client Passager",
        email="passager@test.tn",
        telephone="99887766",
        duree_heures=48
    )
    carte = await carte_abonnement_service.demander_carte_temporaire(session, data)
    assert carte.id is not None
    assert carte.type_carte == TypeCarte.TEMPORAIRE
    assert carte.numero_carte.startswith("CARD-TEMP-")
    assert carte.statut == StatutCarte.ACTIVE
