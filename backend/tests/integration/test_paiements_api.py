from datetime import datetime, timezone
import pytest


@pytest.mark.asyncio
async def test_paiements_api(client):
    # Setup
    st_res = await client.post("/api/stations/", json={
        "nom": "St Paiement", "adresse": "Adr", "latitude": 34.0, "longitude": 10.0, "capacite": 10
    })
    tv_res = await client.post("/api/types-velos/", json={"nom": "Type P"})
    v_res = await client.post("/api/velos/", json={
        "numero_serie": "VELO-P-API",
        "couleur": "Noir",
        "statut": "DISPONIBLE",
        "date_acquisition": datetime.now(timezone.utc).isoformat(),
        "type_velo_id": tv_res.json()["id"],
        "station_id": st_res.json()["id"]
    })
    carte_res = await client.post("/api/cartes/temporaire", json={
        "nom_complet": "Paie User", "email": "paie.user@test.tn"
    })
    loc_res = await client.post("/api/locations/", json={
        "velo_id": v_res.json()["id"],
        "carte_id": carte_res.json()["carte"]["id"],
        "station_depart_id": st_res.json()["id"]
    })
    loc_id = loc_res.json()["id"]

    # 1. Create Payment
    paie_payload = {
        "montant": "5.000",
        "type_paiement": "FRAIS_LOCATION",
        "statut": "PAYE",
        "location_id": loc_id
    }
    res = await client.post("/api/paiements/", json=paie_payload)
    assert res.status_code == 201, res.text
    paie_id = res.json()["id"]

    # 2. Get by Location
    res_loc = await client.get(f"/api/paiements/location/{loc_id}")
    assert res_loc.status_code == 200
    assert len(res_loc.json()) >= 1

    # 3. Rembourser Caution
    res_remb = await client.post(f"/api/paiements/rembourser-caution/{loc_id}?montant=20.000")
    assert res_remb.status_code == 200
    assert res_remb.json()["statut"] == "REMBOURSE"
    assert res_remb.json()["type_paiement"] == "CAUTION"
