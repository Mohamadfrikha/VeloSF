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


@pytest.mark.asyncio
async def test_fournisseurs_api_unique_constraints(client):
    res1 = await client.post(
        "/api/fournisseurs/",
        json={
            "nom": "Fournisseur Alpha",
            "email": "alpha@velosf.tn",
            "telephone": "74555111",
            "adresse": "Rue Habib Bourguiba, Sfax",
        },
    )
    assert res1.status_code == 201, res1.text

    # Même téléphone -> 409
    res_dup_tel = await client.post(
        "/api/fournisseurs/",
        json={
            "nom": "Fournisseur Beta",
            "email": "beta@velosf.tn",
            "telephone": "74555111",
            "adresse": "Avenue Majida Boulila, Sfax",
        },
    )
    assert res_dup_tel.status_code == 409

    # Même email -> 409
    res_dup_email = await client.post(
        "/api/fournisseurs/",
        json={
            "nom": "Fournisseur Gamma",
            "email": "ALPHA@velosf.tn",
            "telephone": "74555222",
            "adresse": "Avenue Majida Boulila, Sfax",
        },
    )
    assert res_dup_email.status_code == 409

    res2 = await client.post(
        "/api/fournisseurs/",
        json={
            "nom": "Fournisseur Beta",
            "email": "beta@velosf.tn",
            "telephone": "74555222",
            "adresse": "Avenue Majida Boulila, Sfax",
        },
    )
    assert res2.status_code == 201, res2.text
    f2_id = res2.json()["id"]

    # Modification vers le téléphone de f1 -> 409
    res_up_dup = await client.put(f"/api/fournisseurs/{f2_id}", json={"telephone": "74555111"})
    assert res_up_dup.status_code == 409

    # Modification en conservant son propre téléphone -> 200
    res_up_ok = await client.put(f"/api/fournisseurs/{f2_id}", json={"telephone": "74555222", "nom": "Fournisseur Beta 2"})
    assert res_up_ok.status_code == 200
    assert res_up_ok.json()["nom"] == "Fournisseur Beta 2"
