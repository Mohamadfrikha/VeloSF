import pytest


@pytest.mark.asyncio
async def test_camions_api(client, responsable_client, abonne_client):
    # 1. Create Camion as RESPONSABLE
    payload = {
        "immatriculation": "123 TUN 456",
        "capacite": 10,
        "est_disponible": True,
        "description": "Camion de redistribution"
    }
    res = await responsable_client.post("/api/camions/", json=payload)
    assert res.status_code == 201, res.text
    camion_id = res.json()["id"]

    # 2. Get All
    res_all = await responsable_client.get("/api/camions/")
    assert res_all.status_code == 200
    assert len(res_all.json()) >= 1

    # 3. Get One
    res_one = await responsable_client.get(f"/api/camions/{camion_id}")
    assert res_one.status_code == 200
    assert res_one.json()["immatriculation"] == "123 TUN 456"

    # 4. Update
    res_up = await responsable_client.put(f"/api/camions/{camion_id}", json={
        "capacite": 15
    })
    assert res_up.status_code == 200
    assert res_up.json()["capacite"] == 15

    # 5. ABONNE cannot create camion
    res_forbid = await abonne_client.post("/api/camions/", json={
        "immatriculation": "789 TUN 123", "capacite": 5
    })
    assert res_forbid.status_code == 403
