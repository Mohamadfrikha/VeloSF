from datetime import datetime, timezone
import pytest


@pytest.mark.asyncio
async def test_reparations_api(client):
    # Setup
    st_res = await client.post("/api/stations/", json={
        "nom": "St Rep", "adresse": "Adr", "latitude": 34.0, "longitude": 10.0, "capacite": 10
    })
    tv_res = await client.post("/api/types-velos/", json={"nom": "Type Rep"})
    v_res = await client.post("/api/velos/", json={
        "numero_serie": "VELO-REP-API",
        "couleur": "Bleu",
        "statut": "DISPONIBLE",
        "date_acquisition": datetime.now(timezone.utc).isoformat(),
        "type_velo_id": tv_res.json()["id"],
        "station_id": st_res.json()["id"]
    })
    u_res = await client.post("/api/utilisateurs/", json={
        "keycloak_id": "tech-rep-api", "nom_complet": "Tech Reparation", "email": "reptech@velosf.tn"
    })
    rec_res = await client.post("/api/reclamations/", json={
        "diagnostic": "Chaîne cassée", "velo_id": v_res.json()["id"], "technicien_id": u_res.json()["id"]
    })

    # 1. Planifier Réparation (US8)
    rep_payload = {
        "description": "Remplacement de la chaîne",
        "cout": 12.0,
        "reclamation_id": rec_res.json()["id"],
        "technicien_id": u_res.json()["id"],
        "statut": "EN_COURS"
    }
    res = await client.post("/api/reparations/", json=rep_payload)
    assert res.status_code == 201, res.text
    rep_id = res.json()["id"]

    # 2. Get All
    res_all = await client.get("/api/reparations/")
    assert res_all.status_code == 200
    assert len(res_all.json()) >= 1

    # 3. Update to TERMINEE
    res_up = await client.put(f"/api/reparations/{rep_id}", json={"statut": "TERMINEE", "cout": 15.0})
    assert res_up.status_code == 200
    assert res_up.json()["statut"] == "TERMINEE"

    # 4. Check bike is back to DISPONIBLE
    v_check = await client.get(f"/api/velos/{v_res.json()['id']}")
    assert v_check.json()["statut"] == "DISPONIBLE"
