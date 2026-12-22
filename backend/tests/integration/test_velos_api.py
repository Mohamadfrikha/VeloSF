from datetime import datetime, timezone
import pytest


@pytest.mark.asyncio
async def test_velos_api_endpoints(client):
    # Setup station & type_velo
    st_res = await client.post("/api/stations/", json={
        "nom": "Station Velo API", "adresse": "Rue API", "latitude": 34.0, "longitude": 10.0, "capacite": 10
    })
    st_id = st_res.json()["id"]

    tv_res = await client.post("/api/types-velos/", json={"nom": "Type Velo API"})
    tv_id = tv_res.json()["id"]

    # 1. Create Velo
    v_payload = {
        "numero_serie": "VELO-API-001",
        "couleur": "Vert",
        "statut": "DISPONIBLE",
        "date_acquisition": datetime.now(timezone.utc).isoformat(),
        "type_velo_id": tv_id,
        "station_id": st_id
    }
    res = await client.post("/api/velos/", json=v_payload)
    assert res.status_code == 201, res.text
    velo_id = res.json()["id"]

    # 2. Get All
    res_all = await client.get("/api/velos/")
    assert res_all.status_code == 200
    assert len(res_all.json()) >= 1

    # 3. Get One
    res_one = await client.get(f"/api/velos/{velo_id}")
    assert res_one.status_code == 200
    assert res_one.json()["numero_serie"] == "VELO-API-001"

    # 4. Update
    res_up = await client.put(f"/api/velos/{velo_id}", json={"couleur": "Noir Mat"})
    assert res_up.status_code == 200
    assert res_up.json()["couleur"] == "Noir Mat"

    # 5. Delete
    res_del = await client.delete(f"/api/velos/{velo_id}")
    assert res_del.status_code == 200


@pytest.mark.asyncio
async def test_velos_api_rejects_when_station_full(client):
    st_res = await client.post("/api/stations/", json={
        "nom": "Station Capacite 1", "adresse": "Rue Limite", "latitude": 34.1, "longitude": 10.1, "capacite": 1
    })
    assert st_res.status_code == 201, st_res.text
    st_id = st_res.json()["id"]

    tv_res = await client.post("/api/types-velos/", json={"nom": "Type Capacite API"})
    assert tv_res.status_code == 201, tv_res.text
    tv_id = tv_res.json()["id"]

    res1 = await client.post("/api/velos/", json={
        "numero_serie": "VELO-LIM-001",
        "couleur": "Bleu",
        "statut": "DISPONIBLE",
        "date_acquisition": datetime.now(timezone.utc).isoformat(),
        "type_velo_id": tv_id,
        "station_id": st_id,
    })
    assert res1.status_code == 201, res1.text

    res2 = await client.post("/api/velos/", json={
        "numero_serie": "VELO-LIM-002",
        "couleur": "Rouge",
        "statut": "DISPONIBLE",
        "date_acquisition": datetime.now(timezone.utc).isoformat(),
        "type_velo_id": tv_id,
        "station_id": st_id,
    })
    assert res2.status_code == 409
    assert "Capacité" in res2.json()["detail"]
