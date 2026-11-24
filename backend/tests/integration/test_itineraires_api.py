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
