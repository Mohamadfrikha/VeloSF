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
