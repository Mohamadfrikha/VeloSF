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
