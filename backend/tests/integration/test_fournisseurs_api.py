import pytest


@pytest.mark.asyncio
async def test_fournisseurs_api_endpoints(client):
    # 1. Create
    payload = {
        "nom": "Cycles du Sud",
        "email": "contact@cyclessud.tn",
        "telephone": "74888999",
        "adresse": "Zone Industrielle Poudriere, Sfax"
    }
    res = await client.post("/api/fournisseurs/", json=payload)
    assert res.status_code == 201, res.text
    f_id = res.json()["id"]

    # 2. List
    res_list = await client.get("/api/fournisseurs/")
    assert res_list.status_code == 200
    assert len(res_list.json()) >= 1

    # 3. Get one
    res_one = await client.get(f"/api/fournisseurs/{f_id}")
    assert res_one.status_code == 200
    assert res_one.json()["nom"] == "Cycles du Sud"

    # 4. Update
    res_up = await client.put(f"/api/fournisseurs/{f_id}", json={"telephone": "74000000"})
    assert res_up.status_code == 200
    assert res_up.json()["telephone"] == "74000000"

    # 5. Delete
    res_del = await client.delete(f"/api/fournisseurs/{f_id}")
    assert res_del.status_code == 200
