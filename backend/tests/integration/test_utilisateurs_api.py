import pytest


@pytest.mark.asyncio
async def test_utilisateurs_inscription_and_profile(client):
    # 1. Public Inscription (US9)
    inscr_payload = {
        "nom_complet": "Salma Ben Ali",
        "email": "salma@test.tn",
        "telephone": "21212121",
        "cin": "11223344",
        "type_choisi": "ABONNEMENT"
    }
    res = await client.post("/api/utilisateurs/inscription", json=inscr_payload)
    assert res.status_code == 201, res.text
    data = res.json()
    assert data["utilisateur"]["email"] == "salma@test.tn"
    assert data["carte"] is not None
    assert data["carte"]["type_carte"] == "ABONNEMENT"
    u_id = data["utilisateur"]["id"]

    # 2. Get User
    res_one = await client.get(f"/api/utilisateurs/{u_id}")
    assert res_one.status_code == 200
    assert res_one.json()["nom_complet"] == "Salma Ben Ali"

    # 3. Update User
    res_up = await client.put(f"/api/utilisateurs/{u_id}", json={"telephone": "22222222"})
    assert res_up.status_code == 200
    assert res_up.json()["telephone"] == "22222222"

    # 4. List All
    res_all = await client.get("/api/utilisateurs/")
    assert res_all.status_code == 200
    assert len(res_all.json()) >= 1


@pytest.mark.asyncio
async def test_techniciens_management_and_first_login_password_change(
    responsable_client,
    technicien_client,
    monkeypatch,
):
    from src.integrations import email_service
    from src.integrations.keycloak import keycloak_service
    from tests.conftest import TECHNICIEN_DICT

    sent = {}

    async def fake_kc_create(data):
        sent["kc_password"] = data.password
        return TECHNICIEN_DICT["sub"]

    async def fake_email(to_email, nom_complet, temp_password, login_url=None):
        sent["email"] = to_email
        sent["email_password"] = temp_password

    async def fake_kc_list():
        return [{"id": TECHNICIEN_DICT["sub"], "email": TECHNICIEN_DICT["email"]}]

    async def fake_verify(email, pwd):
        return pwd == sent["email_password"]

    async def fake_reset(kc_id, new_pwd, temporary=False):
        sent["reset_to"] = (kc_id, new_pwd, temporary)

    monkeypatch.setattr(keycloak_service, "create_technicien", fake_kc_create)
    monkeypatch.setattr(email_service, "send_technicien_credentials_email", fake_email)
    monkeypatch.setattr(keycloak_service, "get_techniciens", fake_kc_list)
    monkeypatch.setattr(keycloak_service, "verify_password", fake_verify)
    monkeypatch.setattr(keycloak_service, "reset_user_password", fake_reset)

    # 1. Responsable crée un technicien sans fournir de mot de passe (généré automatiquement)
    create_res = await responsable_client.post("/api/utilisateurs/techniciens", json={
        "nom_complet": "Mohamed Technicien",
        "email": TECHNICIEN_DICT["email"],
        "telephone": "22111222",
        "cin": "22222222",
    })
    assert create_res.status_code == 201, create_res.text
    tech_body = create_res.json()
    assert tech_body["doit_changer_mot_de_passe"] is True
    assert sent["email"] == TECHNICIEN_DICT["email"]
    assert sent["email_password"] == sent["kc_password"]
    assert len(sent["email_password"]) >= 10

    # 2. Le technicien ne peut pas gérer d'autres techniciens (403)
    assert (await technicien_client.get("/api/utilisateurs/techniciens")).status_code == 403

    # 3. Responsable liste les techniciens
    list_res = await responsable_client.get("/api/utilisateurs/techniciens")
    assert list_res.status_code == 200
    assert any(t["id"] == tech_body["id"] for t in list_res.json())

    # 4. Le technicien connecté voit doit_changer_mot_de_passe=True sur /me
    me_res = await technicien_client.get("/api/utilisateurs/me")
    assert me_res.status_code == 200
    assert me_res.json()["doit_changer_mot_de_passe"] is True

    # 5. Le technicien change son mot de passe après sa première connexion
    pw_res = await technicien_client.post("/api/utilisateurs/me/mot-de-passe", json={
        "ancien_mot_de_passe": sent["email_password"],
        "nouveau_mot_de_passe": "MonNouveauMdp2026",
    })
    assert pw_res.status_code == 200, pw_res.text
    assert pw_res.json()["doit_changer_mot_de_passe"] is False
    assert sent["reset_to"] == (TECHNICIEN_DICT["sub"], "MonNouveauMdp2026", False)
