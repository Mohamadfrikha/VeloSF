from datetime import datetime, timezone
import pytest


@pytest.mark.asyncio
async def test_reclamations_api(client):
    # Setup station, type_velo, velo, and user
    st_res = await client.post("/api/stations/", json={
        "nom": "Station Rec", "adresse": "Adr Rec", "latitude": 34.0, "longitude": 10.0, "capacite": 10
    })
    st_id = st_res.json()["id"]

    tv_res = await client.post("/api/types-velos/", json={"nom": "Type Rec"})
    tv_id = tv_res.json()["id"]

    v_res = await client.post("/api/velos/", json={
        "numero_serie": "VELO-REC-API",
        "couleur": "Blanc",
        "statut": "DISPONIBLE",
        "date_acquisition": datetime.now(timezone.utc).isoformat(),
        "type_velo_id": tv_id,
        "station_id": st_id
    })
    velo_id = v_res.json()["id"]

    u_res = await client.post("/api/utilisateurs/", json={
        "keycloak_id": "tech-rec-api",
        "nom_complet": "Technicien Rec",
        "email": "techrec@velosf.tn"
    })
    tech_id = u_res.json()["id"]

    # 1. Create Reclamation
    payload = {
        "diagnostic": "Roue voilée suite à un choc",
        "velo_id": velo_id,
        "technicien_id": tech_id
    }
    res = await client.post("/api/reclamations/", json=payload)
    assert res.status_code == 201, res.text
    rec_id = res.json()["id"]

    # 2. Get All
    res_all = await client.get("/api/reclamations/")
    assert res_all.status_code == 200
    assert len(res_all.json()) >= 1

    # 3. Get One
    res_one = await client.get(f"/api/reclamations/{rec_id}")
    assert res_one.status_code == 200
    assert res_one.json()["diagnostic"] == "Roue voilée suite à un choc"

    # 4. Update
    res_up = await client.put(f"/api/reclamations/{rec_id}", json={"diagnostic": "Roue et rayons endommagés"})
    assert res_up.status_code == 200
    assert res_up.json()["diagnostic"] == "Roue et rayons endommagés"
