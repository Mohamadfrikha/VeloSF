from datetime import datetime, timezone, timedelta
import pytest


@pytest.mark.asyncio
async def test_itineraires_api(client, responsable_client, abonne_client):
    # Setup responsable
    u_res = await client.post("/api/utilisateurs/", json={
        "keycloak_id": "845017c5-c40f-4f4b-8f5a-8d51608ec961",
        "nom_complet": "Ahmed Responsable",
        "email": "responsable@velosf.tn"
    })
    resp_id = u_res.json()["id"]

    # 1. Create Itinéraire as RESPONSABLE (US16)
    payload = {
        "nom": "Circuit Centre-Universite",
        "description": "Redistribution des vélos entre le centre et l'université",
        "date_prevue": (datetime.now(timezone.utc) + timedelta(days=1)).isoformat(),
        "responsable_id": resp_id
    }
    res = await responsable_client.post("/api/itineraires/", json=payload)
    assert res.status_code == 201, res.text
    itin_id = res.json()["id"]

    # 2. Get All
    res_all = await responsable_client.get("/api/itineraires/")
    assert res_all.status_code == 200
    assert len(res_all.json()) >= 1

    # 3. Get One
    res_one = await responsable_client.get(f"/api/itineraires/{itin_id}")
    assert res_one.status_code == 200
    assert res_one.json()["nom"] == "Circuit Centre-Universite"

    # 4. Update
    res_up = await responsable_client.put(f"/api/itineraires/{itin_id}", json={
        "description": "Circuit modifié"
    })
    assert res_up.status_code == 200
    assert res_up.json()["description"] == "Circuit modifié"

    # 5. ABONNE cannot create or update itinéraire (Permission check)
    res_forbid = await abonne_client.post("/api/itineraires/", json=payload)
    assert res_forbid.status_code == 403


@pytest.mark.asyncio
async def test_itineraires_api_with_camion_and_ordered_stations(client, responsable_client):
    u_res = await client.post("/api/utilisateurs/", json={
        "keycloak_id": "resp-itin-stations",
        "nom_complet": "Resp Itineraire",
        "email": "resp.itin@velosf.tn",
    })
    resp_id = u_res.json()["id"]

    cam_res = await client.post("/api/camions/", json={
        "immatriculation": "214 TUN 9001",
        "capacite": 14,
        "est_disponible": True,
    })
    camion_id = cam_res.json()["id"]

    s1_res = await client.post("/api/stations/", json={
        "nom": "Station A", "adresse": "Adresse A Sfax", "latitude": 34.74, "longitude": 10.75, "capacite": 12
    })
    s2_res = await client.post("/api/stations/", json={
        "nom": "Station B", "adresse": "Adresse B Sfax", "latitude": 34.75, "longitude": 10.76, "capacite": 12
    })
    s1_id = s1_res.json()["id"]
    s2_id = s2_res.json()["id"]

    res = await responsable_client.post("/api/itineraires/", json={
        "nom": "Circuit A -> B",
        "date_prevue": (datetime.now(timezone.utc) + timedelta(days=1)).isoformat(),
        "responsable_id": resp_id,
        "camion_id": camion_id,
        "etapes": [
            {"ordre": 1, "station_id": s1_id, "type_etape": "COLLECTE", "nombre_velos": 5},
            {"ordre": 2, "station_id": s2_id, "type_etape": "DEPOT", "nombre_velos": 5},
        ],
    })
    assert res.status_code == 201, res.text
    body = res.json()
    assert body["camion_id"] == camion_id
    assert [e["station_id"] for e in body["etapes"]] == [s1_id, s2_id]
    assert [e["ordre"] for e in body["etapes"]] == [1, 2]

    # Réordonner B -> A via PUT
    res_up = await responsable_client.put(f"/api/itineraires/{body['id']}", json={
        "etapes": [
            {"ordre": 1, "station_id": s2_id, "type_etape": "COLLECTE", "nombre_velos": 2},
            {"ordre": 2, "station_id": s1_id, "type_etape": "DEPOT", "nombre_velos": 2},
        ],
    })
    assert res_up.status_code == 200, res_up.text
    assert [e["station_id"] for e in res_up.json()["etapes"]] == [s2_id, s1_id]
