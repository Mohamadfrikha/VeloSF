import pytest


@pytest.mark.asyncio
async def test_types_velos_api_endpoints(client):
    # 1. Create
    payload = {
        "nom": "Vélo Cargo",
        "description": "Vélo biporteur pour transport"
    }
    res = await client.post("/api/types-velos/", json=payload)
    assert res.status_code == 201, res.text
    tv_id = res.json()["id"]

    # 2. Get All
    res_all = await client.get("/api/types-velos/")
    assert res_all.status_code == 200
    assert len(res_all.json()) >= 1

    # 3. Get One
    res_one = await client.get(f"/api/types-velos/{tv_id}")
    assert res_one.status_code == 200
    assert res_one.json()["nom"] == "Vélo Cargo"

    # 4. Update
    res_up = await client.put(f"/api/types-velos/{tv_id}", json={"description": "Cargo électrique"})
    assert res_up.status_code == 200
    assert res_up.json()["description"] == "Cargo électrique"

    # 5. Delete
    res_del = await client.delete(f"/api/types-velos/{tv_id}")
    assert res_del.status_code == 204
