import pytest


@pytest.mark.asyncio
async def test_cartes_api_endpoints(client):
    # 1. Demander une carte temporaire (US11)
    temp_payload = {
        "nom_complet": "Passager Occasionnel",
        "email": "passager.api@test.tn",
        "telephone": "29111222",
        "cin": "07111222",
        "duree_heures": 24,
        "montant_frais": 5.0,
        "montant_garantie": 20.0
    }
    res_temp = await client.post("/api/cartes/temporaire", json=temp_payload)
    assert res_temp.status_code == 201, res_temp.text
    temp_data = res_temp.json()
    assert temp_data["carte"]["type_carte"] == "TEMPORAIRE"
    assert float(temp_data["total_paye"]) == 25.0
    num_carte = temp_data["carte"]["numero_carte"]
    carte_id = temp_data["carte"]["id"]

    # 2. Consulter par numéro de carte
    res_num = await client.get(f"/api/cartes/numero/{num_carte}")
    assert res_num.status_code == 200
    assert res_num.json()["id"] == carte_id

    # 3. Consulter toutes les cartes
    res_all = await client.get("/api/cartes/")
    assert res_all.status_code == 200
    assert len(res_all.json()) >= 1

    # 4. Update
    res_up = await client.put(f"/api/cartes/{carte_id}", json={"statut": "RESTITUEE"})
    assert res_up.status_code == 200
    assert res_up.json()["statut"] == "RESTITUEE"
