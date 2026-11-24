from datetime import datetime, timezone
import pytest


@pytest.mark.asyncio
async def test_locations_api_lifecycle(client):
    # Setup stations, type_velo, velo, and carte
    st1_res = await client.post("/api/stations/", json={
        "nom": "Station Loc Depart", "adresse": "Adr 1", "latitude": 34.0, "longitude": 10.0, "capacite": 10
    })
    st1_id = st1_res.json()["id"]

    st2_res = await client.post("/api/stations/", json={
        "nom": "Station Loc Arrivee", "adresse": "Adr 2", "latitude": 34.1, "longitude": 10.1, "capacite": 10
    })
    st2_id = st2_res.json()["id"]

    tv_res = await client.post("/api/types-velos/", json={"nom": "Type Loc API"})
    tv_id = tv_res.json()["id"]

    v_res = await client.post("/api/velos/", json={
        "numero_serie": "VELO-LOC-API",
        "couleur": "Rouge",
        "statut": "DISPONIBLE",
        "date_acquisition": datetime.now(timezone.utc).isoformat(),
        "type_velo_id": tv_id,
        "station_id": st1_id
    })
    velo_id = v_res.json()["id"]

    carte_res = await client.post("/api/cartes/temporaire", json={
        "nom_complet": "Client Location", "email": "client.loc@test.tn"
    })
    carte_id = carte_res.json()["carte"]["id"]

    # 1. Start Rental (US10 / US12)
    loc_payload = {
        "velo_id": velo_id,
        "carte_id": carte_id,
        "station_depart_id": st1_id
    }
    res_loc = await client.post("/api/locations/", json=loc_payload)
    assert res_loc.status_code == 201, res_loc.text
    loc_data = res_loc.json()
    assert loc_data["statut"] == "EN_COURS"
    loc_id = loc_data["id"]

    # Check velo is now LOUE
    v_check = await client.get(f"/api/velos/{velo_id}")
    assert v_check.json()["statut"] == "LOUE"

    # 2. Return Bike (US13 / US14)
    retour_payload = {"station_arrivee_id": st2_id}
    res_retour = await client.patch(f"/api/locations/{loc_id}/retour", json=retour_payload)
    assert res_retour.status_code == 200, res_retour.text
    retour_data = res_retour.json()
    assert retour_data["location"]["statut"] == "TERMINEE"
    assert retour_data["location"]["station_arrivee_id"] == st2_id
    assert retour_data["garantie_remboursee"] is not None

    # Check velo is back to DISPONIBLE at st2
    v_check2 = await client.get(f"/api/velos/{velo_id}")
    assert v_check2.json()["statut"] == "DISPONIBLE"
    assert v_check2.json()["station_id"] == st2_id

    # 3. Check movements (US15)
    res_mouv = await client.get(f"/api/locations/mouvements?station_id={st1_id}")
    assert res_mouv.status_code == 200
    mouv_data = res_mouv.json()
    assert mouv_data["total_departs"] >= 1
