import pytest


@pytest.mark.asyncio
async def test_stations_api_endpoints(client):
    # 1. Create Station
    payload = {
        "nom": "Station Sfax El Jadida",
        "adresse": "Route El Ain Km 2, Sfax",
        "latitude": 34.73,
        "longitude": 10.75,
        "capacite": 15,
        "est_active": True
    }
    res = await client.post("/api/stations/", json=payload)
    assert res.status_code == 201, res.text
    data = res.json()
    assert data["nom"] == "Station Sfax El Jadida"
    st_id = data["id"]

    # 2. Get All
    res_all = await client.get("/api/stations/")
    assert res_all.status_code == 200
    assert len(res_all.json()) >= 1

    # 3. Get One
    res_one = await client.get(f"/api/stations/{st_id}")
    assert res_one.status_code == 200
    assert res_one.json()["id"] == st_id

    # 4. Update
    res_up = await client.put(f"/api/stations/{st_id}", json={"capacite": 20})
    assert res_up.status_code == 200
    assert res_up.json()["capacite"] == 20

    # 5. Delete
    res_del = await client.delete(f"/api/stations/{st_id}")
    assert res_del.status_code == 204

    # 6. Verify 404
    res_404 = await client.get(f"/api/stations/{st_id}")
    assert res_404.status_code == 404


@pytest.mark.asyncio
async def test_stations_unauthorized_role(abonne_client):
    # ABONNE cannot create station (only ADMIN/RESPONSABLE)
    payload = {
        "nom": "Station Non Autorisée",
        "adresse": "Rue X",
        "latitude": 34.0,
        "longitude": 10.0,
        "capacite": 10
    }
    res = await abonne_client.post("/api/stations/", json=payload)
    assert res.status_code == 403
