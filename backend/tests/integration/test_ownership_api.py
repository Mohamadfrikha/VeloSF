"""Un abonné n'accède qu'à ses propres cartes, locations et paiements."""
from datetime import datetime, timezone

from tests.conftest import ABONNE_DICT


async def _setup(client):
    # Profil applicatif de l'abonné connecté (même "sub" que le jeton de test)
    me = await client.post("/api/utilisateurs/", json={
        "keycloak_id": ABONNE_DICT["sub"],
        "nom_complet": "Ali Abonne",
        "email": "ali.owner@test.tn",
    })
    assert me.status_code == 201, me.text
    other = await client.post("/api/utilisateurs/", json={
        "keycloak_id": "someone-else",
        "nom_complet": "Autre Abonne",
        "email": "other.owner@test.tn",
    })
    assert other.status_code == 201, other.text

    my_card = await client.post("/api/cartes/", json={
        "type_carte": "ABONNEMENT", "utilisateur_id": me.json()["id"]
    })
    other_card = await client.post("/api/cartes/", json={
        "type_carte": "ABONNEMENT", "utilisateur_id": other.json()["id"]
    })

    st = await client.post("/api/stations/", json={
        "nom": "Station Owner", "adresse": "Adr Owner", "latitude": 34.7,
        "longitude": 10.7, "capacite": 10
    })
    tv = await client.post("/api/types-velos/", json={"nom": "Type Owner"})
    velos = []
    for i in range(2):
        v = await client.post("/api/velos/", json={
            "numero_serie": f"VELO-OWN-{i}",
            "couleur": "Vert",
            "statut": "DISPONIBLE",
            "date_acquisition": datetime.now(timezone.utc).isoformat(),
            "type_velo_id": tv.json()["id"],
            "station_id": st.json()["id"],
        })
        velos.append(v.json()["id"])

    return {
        "my_card": my_card.json(),
        "other_card": other_card.json(),
        "station_id": st.json()["id"],
        "velos": velos,
    }


async def test_abonne_card_access(client, abonne_client):
    data = await _setup(client)

    # Ses propres cartes uniquement
    mine = await abonne_client.get("/api/cartes/mes-cartes")
    assert mine.status_code == 200
    assert [c["id"] for c in mine.json()] == [data["my_card"]["id"]]

    assert (await abonne_client.get(f"/api/cartes/{data['my_card']['id']}")).status_code == 200
    assert (await abonne_client.get(f"/api/cartes/{data['other_card']['id']}")).status_code == 403
    numero = data["other_card"]["numero_carte"]
    assert (await abonne_client.get(f"/api/cartes/numero/{numero}")).status_code == 403

    # Le personnel garde l'accès complet
    assert (await client.get(f"/api/cartes/{data['other_card']['id']}")).status_code == 200


async def test_abonne_cannot_rent_with_someone_elses_card(client, abonne_client):
    data = await _setup(client)

    denied = await abonne_client.post("/api/locations/", json={
        "velo_id": data["velos"][0],
        "carte_id": data["other_card"]["id"],
        "station_depart_id": data["station_id"],
    })
    assert denied.status_code == 403

    allowed = await abonne_client.post("/api/locations/", json={
        "velo_id": data["velos"][0],
        "carte_id": data["my_card"]["id"],
        "station_depart_id": data["station_id"],
    })
    assert allowed.status_code == 201, allowed.text
    my_loc_id = allowed.json()["id"]

    # Location d'un autre utilisateur (créée par le personnel)
    other_loc = await client.post("/api/locations/", json={
        "velo_id": data["velos"][1],
        "carte_id": data["other_card"]["id"],
        "station_depart_id": data["station_id"],
    })
    assert other_loc.status_code == 201, other_loc.text
    other_loc_id = other_loc.json()["id"]

    mes_locations = await abonne_client.get("/api/locations/mes-locations")
    assert mes_locations.status_code == 200
    assert [loc["id"] for loc in mes_locations.json()] == [my_loc_id]

    assert (await abonne_client.get(f"/api/locations/{my_loc_id}")).status_code == 200
    assert (await abonne_client.get(f"/api/locations/{other_loc_id}")).status_code == 403
    assert (await abonne_client.get(f"/api/paiements/location/{other_loc_id}")).status_code == 403

    # Restitution du vélo d'un autre : refusée
    retour = await abonne_client.patch(
        f"/api/locations/{other_loc_id}/retour",
        json={"station_arrivee_id": data["station_id"]},
    )
    assert retour.status_code == 403


async def test_mes_locations_requires_profile(occasionnel_client):
    # Aucun profil applicatif lié à ce compte Keycloak
    res = await occasionnel_client.get("/api/locations/mes-locations")
    assert res.status_code == 404


async def test_responsable_can_delete_station(client, responsable_client):
    st = await client.post("/api/stations/", json={
        "nom": "Station Delete", "adresse": "Adr Delete", "latitude": 34.7,
        "longitude": 10.7, "capacite": 5
    })
    res = await responsable_client.delete(f"/api/stations/{st.json()['id']}")
    assert res.status_code == 204


async def test_password_reset_does_not_reveal_accounts(client, monkeypatch):
    from src.integrations.keycloak import keycloak_service

    async def fake_send(email):
        return email == "known@test.tn"

    monkeypatch.setattr(keycloak_service, "send_password_reset_email", fake_send)
    known = await client.post("/api/utilisateurs/mot-de-passe-oublie", json={"email": "known@test.tn"})
    unknown = await client.post("/api/utilisateurs/mot-de-passe-oublie", json={"email": "nobody@test.tn"})
    assert known.status_code == unknown.status_code == 202
    assert known.json() == unknown.json()


async def test_inscription_with_password_creates_keycloak_account(client, monkeypatch):
    from src.integrations.keycloak import keycloak_service
    calls = {}

    async def fake_create(email, nom_complet, password, role_name):
        calls.update(email=email, role=role_name)
        return "kc-new-user"

    monkeypatch.setattr(keycloak_service, "create_user_with_role", fake_create)
    res = await client.post("/api/utilisateurs/inscription", json={
        "nom_complet": "Nour Gharbi",
        "email": "nour@test.tn",
        "password": "velosf2026",
        "type_choisi": "ABONNEMENT",
        "keycloak_id": "attacker-chosen-id",
    })
    assert res.status_code == 201, res.text
    assert res.json()["utilisateur"]["keycloak_id"] == "kc-new-user"
    assert calls == {"email": "nour@test.tn", "role": "ABONNE"}


async def test_inscription_rejects_weak_password(client):
    res = await client.post("/api/utilisateurs/inscription", json={
        "nom_complet": "Weak Pwd",
        "email": "weak@test.tn",
        "password": "onlyletters",
    })
    assert res.status_code == 422
