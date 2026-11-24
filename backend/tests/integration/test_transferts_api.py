from datetime import datetime, timezone
import pytest


@pytest.mark.asyncio
async def test_transferts_api(client, responsable_client, technicien_client):
    # Setup
    st1_res = await client.post("/api/stations/", json={
        "nom": "Station Pleine", "adresse": "Centre Ville", "latitude": 34.0, "longitude": 10.0, "capacite": 10
    })
    st1_id = st1_res.json()["id"]

    st2_res = await client.post("/api/stations/", json={
        "nom": "Station Vide", "adresse": "Universite", "latitude": 34.1, "longitude": 10.1, "capacite": 10
    })
    st2_id = st2_res.json()["id"]

    tv_res = await client.post("/api/types-velos/", json={"nom": "Type Trans API"})
    tv_id = tv_res.json()["id"]

    v_res = await client.post("/api/velos/", json={
        "numero_serie": "VELO-TR-001",
        "couleur": "Vert",
        "statut": "DISPONIBLE",
        "date_acquisition": datetime.now(timezone.utc).isoformat(),
        "type_velo_id": tv_id,
        "station_id": st1_id
    })
    velo_id = v_res.json()["id"]

    u_res = await client.post("/api/utilisateurs/", json={
        "keycloak_id": "0edf98ab-477e-4f5a-9aa6-a65d5453c775",
        "nom_complet": "Technicien Transfert",
        "email": "tech.tr@velosf.tn"
    })
    tech_id = u_res.json()["id"]

    cam_res = await responsable_client.post("/api/camions/", json={
        "immatriculation": "333 TUN 333", "capacite": 10
    })
    cam_id = cam_res.json()["id"]

    itin_res = await responsable_client.post("/api/itineraires/", json={
        "nom": "Circuit Transfert",
        "date_prevue": datetime.now(timezone.utc).isoformat(),
        "responsable_id": tech_id
    })
    itin_id = itin_res.json()["id"]

    m_res = await responsable_client.post("/api/missions/", json={
        "titre": "Mission Deplacement",
        "technicien_id": tech_id,
        "camion_id": cam_id,
        "itineraire_id": itin_id
    })
    mission_id = m_res.json()["id"]

    # 1. Technicien records bike movement (US19 : station pleine -> vide)
    transfert_payload = {
        "velo_id": velo_id,
        "station_depart_id": st1_id,
        "station_arrivee_id": st2_id,
        "mission_id": mission_id
    }
    res = await technicien_client.post("/api/transferts-velos/", json=transfert_payload)
    assert res.status_code == 201, res.text
    t_data = res.json()
    assert t_data["velo_id"] == velo_id
    assert t_data["station_arrivee_id"] == st2_id
    t_id = t_data["id"]

    # 2. Check bike location moved to st2
    v_check = await client.get(f"/api/velos/{velo_id}")
    assert v_check.json()["station_id"] == st2_id

    # 3. Consult transferts by mission
    res_m = await technicien_client.get(f"/api/transferts-velos/mission/{mission_id}")
    assert res_m.status_code == 200
    assert len(res_m.json()) >= 1

    # 4. Get one
    res_one = await technicien_client.get(f"/api/transferts-velos/{t_id}")
    assert res_one.status_code == 200
    assert res_one.json()["id"] == t_id
