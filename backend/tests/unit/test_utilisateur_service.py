import pytest
from fastapi import HTTPException
from src.integrations import email_service
from src.integrations.keycloak import keycloak_service
from src.services import utilisateur_service
from src.schemas.utilisateur_schema import (
    ChangePasswordRequest,
    InscriptionCreate,
    TechnicienCreate,
    UtilisateurCreate,
    UtilisateurUpdate,
)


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


@pytest.mark.asyncio
async def test_create_technicien_auto_password_email_and_rollback(session, monkeypatch):
    p1 = email_service.generate_temporary_password()
    p2 = email_service.generate_temporary_password()
    assert len(p1) >= 10 and p1 != p2
    assert any(c.isalpha() for c in p1) and any(c.isdigit() for c in p1)

    kc_calls = []
    kc_deleted = []
    emails_sent = []

    async def fake_kc_create(data):
        kc_calls.append((data.email, data.password))
        return f"kc-{data.email}"

    async def fake_kc_delete(kc_id):
        kc_deleted.append(kc_id)

    async def fake_send_email(to_email, nom_complet, temp_password, login_url=None):
        emails_sent.append((to_email, nom_complet, temp_password))

    monkeypatch.setattr(keycloak_service, "create_technicien", fake_kc_create)
    monkeypatch.setattr(keycloak_service, "delete_technicien", fake_kc_delete)
    monkeypatch.setattr(email_service, "send_technicien_credentials_email", fake_send_email)

    tech = await utilisateur_service.create_technicien(
        session,
        TechnicienCreate(
            nom_complet="Sami Auto",
            email="sami.auto@velosf.tn",
            telephone="22334455",
            cin="11223344",
        ),
    )
    assert tech.doit_changer_mot_de_passe is True
    assert len(kc_calls) == 1
    assert len(emails_sent) == 1
    assert emails_sent[0][0] == "sami.auto@velosf.tn"
    assert emails_sent[0][2] == kc_calls[0][1]
    assert len(emails_sent[0][2]) >= 10

    # Si l'envoi d'email échoue, rollback DB + suppression du compte Keycloak
    async def failing_email(*args, **kwargs):
        raise HTTPException(status_code=502, detail="SMTP error")

    monkeypatch.setattr(email_service, "send_technicien_credentials_email", failing_email)
    with pytest.raises(HTTPException) as exc:
        await utilisateur_service.create_technicien(
            session,
            TechnicienCreate(
                nom_complet="Tech Fail",
                email="tech.fail@velosf.tn",
            ),
        )
    assert exc.value.status_code == 502
    assert kc_deleted == ["kc-tech.fail@velosf.tn"]
    assert await utilisateur_service.get_by_email(session, "tech.fail@velosf.tn") is None


@pytest.mark.asyncio
async def test_change_password_clears_first_login_flag(session, monkeypatch):
    user = await utilisateur_service.create(
        session,
        UtilisateurCreate(
            keycloak_id="kc-tech-pw",
            nom_complet="Tech Password",
            email="tech.pw@velosf.tn",
        ),
    )
    user.doit_changer_mot_de_passe = True
    await session.commit()

    reset_calls = []

    async def fake_verify(email, pwd):
        return pwd == "TempPass123!"

    async def fake_reset(kc_id, new_pwd, temporary=False):
        reset_calls.append((kc_id, new_pwd, temporary))

    monkeypatch.setattr(keycloak_service, "verify_password", fake_verify)
    monkeypatch.setattr(keycloak_service, "reset_user_password", fake_reset)

    with pytest.raises(HTTPException) as bad_old:
        await utilisateur_service.change_password(
            session,
            user,
            ChangePasswordRequest(ancien_mot_de_passe="Wrong123", nouveau_mot_de_passe="NewPass123"),
        )
    assert bad_old.value.status_code == 400

    updated = await utilisateur_service.change_password(
        session,
        user,
        ChangePasswordRequest(ancien_mot_de_passe="TempPass123!", nouveau_mot_de_passe="NewPass123"),
    )
    assert updated.doit_changer_mot_de_passe is False
    assert reset_calls == [("kc-tech-pw", "NewPass123", False)]
