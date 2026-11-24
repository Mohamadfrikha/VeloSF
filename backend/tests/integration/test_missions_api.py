from datetime import datetime, timezone, timedelta
import pytest


@pytest.mark.asyncio
async def test_missions_api(client, responsable_client, technicien_client):
    # Setup dependent entities
    tech_res = await client.post("/api/utilisateurs/", json={
        "keycloak_id": "0edf98ab-477e-4f5a-9aa6-a65d5453c775",
        "nom_complet": "Mohamed Technicien",
        "email": "technicien@velosf.tn"
    })
    tech_id = tech_res.json()["id"]

    cam_res = await responsable_client.post("/api/camions/", json={
        "immatriculation": "111 TUN 222", "capacite": 10
    })
    cam_id = cam_res.json()["id"]

    itin_res = await responsable_client.post("/api/itineraires/", json={
        "nom": "Circuit Mission API",
        "date_prevue": (datetime.now(timezone.utc) + timedelta(days=1)).isoformat(),
        "responsable_id": tech_id
    })
    itin_id = itin_res.json()["id"]

    st_res = await client.post("/api/stations/", json={
        "nom": "Station Mission", "adresse": "Adr M", "latitude": 34.0, "longitude": 10.0, "capacite": 15
    })
    st_id = st_res.json()["id"]

    # 1. Responsable creates Mission with Etapes (US17)
    mission_payload = {
        "titre": "Redistribution des vélos",
        "description": "Equilibrer stations centre et université",
        "statut": "EN_ATTENTE",
        "technicien_id": tech_id,
        "camion_id": cam_id,
        "itineraire_id": itin_id,
        "etapes": [
            {
                "ordre": 1,
                "type_etape": "COLLECTE",
                "description": "Collecter 3 vélos",
                "nombre_velos": 3,
                "station_id": st_id
            }
        ]
    }
    res = await responsable_client.post("/api/missions/", json=mission_payload)
    assert res.status_code == 201, res.text
    m_data = res.json()
    assert m_data["titre"] == "Redistribution des vélos"
    assert len(m_data["etapes"]) == 1
    m_id = m_data["id"]

    # 2. Technicien consults assigned missions (US18)
    res_tech = await technicien_client.get("/api/missions/mes-missions")
    assert res_tech.status_code == 200
    tech_missions = res_tech.json()
    assert len(tech_missions) >= 1
    assert tech_missions[0]["id"] == m_id

    # 3. Technicien updates Mission status to EN_COURS
    res_up = await technicien_client.put(f"/api/missions/{m_id}", json={
        "statut": "EN_COURS"
    })
    assert res_up.status_code == 200
    assert res_up.json()["statut"] == "EN_COURS"
    assert res_up.json()["date_debut"] is not None

    # 4. Add Step to mission
    etape_payload = {
        "ordre": 2,
        "type_etape": "DEPOT",
        "description": "Déposer 3 vélos",
        "nombre_velos": 3,
        "station_id": st_id
    }
    res_etape = await responsable_client.post(f"/api/missions/{m_id}/etapes", json=etape_payload)
    assert res_etape.status_code == 201, res_etape.text
    assert res_etape.json()["ordre"] == 2
