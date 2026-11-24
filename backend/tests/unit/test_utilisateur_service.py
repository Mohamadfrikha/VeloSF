import pytest
from src.services import utilisateur_service
from src.schemas.utilisateur_schema import UtilisateurCreate, UtilisateurUpdate, InscriptionCreate


@pytest.mark.asyncio
async def test_utilisateur_crud(session):
    data = UtilisateurCreate(
        keycloak_id="kc-user-001",
        nom_complet="Anis Ben Salah",
        email="anis@gmail.com",
        telephone="22334455",
        cin="08889999"
    )
    user = await utilisateur_service.create(session, data)
    assert user.id is not None
    assert user.email == "anis@gmail.com"

    # Get by id
    u = await utilisateur_service.get_by_id(session, user.id)
    assert u is not None

    # Get by email
    by_email = await utilisateur_service.get_by_email(session, "anis@gmail.com")
    assert by_email is not None
    assert by_email.id == user.id

    # Get by keycloak_id
    by_kc = await utilisateur_service.get_by_keycloak_id(session, "kc-user-001")
    assert by_kc is not None

    # Update
    up = UtilisateurUpdate(nom_complet="Anis Ben Salah Updated")
    updated = await utilisateur_service.update(session, u, up)
    assert updated.nom_complet == "Anis Ben Salah Updated"

    # Delete
    await utilisateur_service.delete(session, updated)
    assert await utilisateur_service.get_by_id(session, user.id) is None


@pytest.mark.asyncio
async def test_inscription_utilisateur(session):
    data = InscriptionCreate(
        nom_complet="Karim Client",
        email="karim@velosf.tn",
        telephone="55443322",
        cin="12345678",
        type_choisi="ABONNEMENT"
    )
    user, carte = await utilisateur_service.inscrire_utilisateur(session, data)
    assert user.id is not None
    assert carte is not None
    assert carte.type_carte == "ABONNEMENT"
    assert carte.utilisateur_id == user.id
    assert carte.numero_carte.startswith("CARD-AB-")
