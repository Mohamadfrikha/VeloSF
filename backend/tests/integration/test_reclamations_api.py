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

    # Duplicate open reclamation for same bike must be rejected (409)
    dup_res = await client.post("/api/reclamations/", json={
        "diagnostic": "Autre signalement sur le même vélo",
        "velo_id": velo_id,
        "technicien_id": tech_id,
    })
    assert dup_res.status_code == 409

    # 2. Get All
    res_all = await client.get("/api/reclamations/")
    assert res_all.status_code == 200
    assert len(res_all.json()) >= 1

    # 3. Get One
    res_one = await client.get(f"/api/reclamations/{rec_id}")
    assert res_one.status_code == 200
    assert res_one.json()["diagnostic"] == "Roue voilée suite à un choc"

    # 4. Update diagnostic & statut
    res_up = await client.put(f"/api/reclamations/{rec_id}", json={"diagnostic": "Roue et rayons endommagés"})
    assert res_up.status_code == 200
    assert res_up.json()["diagnostic"] == "Roue et rayons endommagés"
    assert res_up.json()["statut"] == "A_ETUDIER"

    res_val = await client.put(f"/api/reclamations/{rec_id}", json={"statut": "VALIDEE"})
    assert res_val.status_code == 200
    assert res_val.json()["statut"] == "VALIDEE"

    res_rej = await client.put(f"/api/reclamations/{rec_id}", json={"statut": "REJETEE"})
    assert res_rej.status_code == 200
    assert res_rej.json()["statut"] == "REJETEE"
    velo_after = await client.get(f"/api/velos/{velo_id}")
    assert velo_after.json()["statut"] == "DISPONIBLE"

    # 5. Delete without planned repair succeeds and keeps bike DISPONIBLE
    res_rec2 = await client.post("/api/reclamations/", json={
        "diagnostic": "Selle desserrée",
        "velo_id": velo_id,
        "technicien_id": tech_id,
    })
    assert res_rec2.status_code == 201
    rec2_id = res_rec2.json()["id"]
    assert (await client.get(f"/api/velos/{velo_id}")).json()["statut"] == "EN_PANNE"

    del_res = await client.delete(f"/api/reclamations/{rec2_id}")
    assert del_res.status_code == 200
    assert (await client.get(f"/api/velos/{velo_id}")).json()["statut"] == "DISPONIBLE"
