import pytest
from datetime import datetime, timezone


@pytest.mark.asyncio
async def test_roles_permissions_matrix(
    responsable_client,
    technicien_client,
    abonne_client,
    occasionnel_client,
    client
):
    """
    Validation complète des 4 profils utilisateurs Keycloak :
    1. RESPONSABLE : gestion stations, fournisseurs, vélos, planification réparations, itinéraires, missions.
    2. TECHNICIEN : diagnostic réclamations, consultation ordres de mission, déplacement vélos.
    3. ABONNE : location vélo avec carte abonné, restitution.
    4. UTILISATEUR_OCCASIONNEL : demande carte temporaire, location, restitution avec remboursement garantie.
    """

    # 1. Test Gestion Parc : seul le RESPONSABLE a le droit d'ajouter des stations et fournisseurs
    st_payload = {
        "nom": "Station Test Roles",
        "adresse": "Route Manzel Chaker Km 1",
        "latitude": 34.73,
        "longitude": 10.74,
        "capacite": 12
    }
    # Responsable réussit
    res_resp = await responsable_client.post("/api/stations/", json=st_payload)
    assert res_resp.status_code == 201
    station_id = res_resp.json()["id"]

    # Technicien est refusé (403)
    res_tech_st = await technicien_client.post("/api/stations/", json=st_payload)
    assert res_tech_st.status_code == 403

    # Abonné est refusé (403)
    res_ab_st = await abonne_client.post("/api/stations/", json=st_payload)
    assert res_ab_st.status_code == 403

    # Occasionnel est refusé (403)
    res_occ_st = await occasionnel_client.post("/api/stations/", json=st_payload)
    assert res_occ_st.status_code == 403

    # 2. Test Consultation : tous les 4 profils peuvent consulter les stations
    assert (await responsable_client.get("/api/stations/")).status_code == 200
    assert (await technicien_client.get("/api/stations/")).status_code == 200
    assert (await abonne_client.get("/api/stations/")).status_code == 200
    assert (await occasionnel_client.get("/api/stations/")).status_code == 200

    # 3. Test Réclamations : TECHNICIEN, RESPONSABLE et clients (avec profil) peuvent déclencher une réclamation
    tv_res = await client.post("/api/types-velos/", json={"nom": "Type Role Test"})
    v_res = await client.post("/api/velos/", json={
        "numero_serie": "VELO-ROLES-001",
        "couleur": "Bleu",
        "statut": "DISPONIBLE",
        "date_acquisition": datetime.now(timezone.utc).isoformat(),
        "type_velo_id": tv_res.json()["id"],
        "station_id": station_id
    })
    v2_res = await client.post("/api/velos/", json={
        "numero_serie": "VELO-ROLES-002",
        "couleur": "Vert",
        "statut": "DISPONIBLE",
        "date_acquisition": datetime.now(timezone.utc).isoformat(),
        "type_velo_id": tv_res.json()["id"],
        "station_id": station_id
    })
    velo_id = v_res.json()["id"]
    velo2_id = v2_res.json()["id"]

    u_tech_res = await client.post("/api/utilisateurs/", json={
        "keycloak_id": "0edf98ab-477e-4f5a-9aa6-a65d5453c775",
        "nom_complet": "Technicien Keycloak",
        "email": "technicien@velosf.tn"
    })
    tech_id = u_tech_res.json()["id"]

    u_ab_res = await client.post("/api/utilisateurs/", json={
        "keycloak_id": "0d4fb5c1-6865-459a-8d49-a525f188fa58",
        "nom_complet": "Abonne Keycloak",
        "email": "abonne@velosf.tn"
    })
    ab_id = u_ab_res.json()["id"]

    rec_payload = {
        "diagnostic": "Roue arrière bloquée",
        "velo_id": velo_id,
        "technicien_id": tech_id
    }

    # Abonné peut créer sa propre réclamation (forcée sur son profil) mais ne peut pas voir toutes ni changer le statut
    ab_rec = await abonne_client.post("/api/reclamations/", json={
        "diagnostic": "Frein avant desserré",
        "velo_id": velo2_id,
    })
    assert ab_rec.status_code == 201
    assert ab_rec.json()["technicien_id"] == ab_id
    assert ab_rec.json()["statut"] == "A_ETUDIER"
    ab_rec_id = ab_rec.json()["id"]

    # Abonné voit ses propres réclamations uniquement, pas la liste globale ni le changement de statut
    assert (await abonne_client.get("/api/reclamations/mes-reclamations")).status_code == 200
    assert (await abonne_client.get("/api/reclamations/")).status_code == 403
    assert (await abonne_client.put(f"/api/reclamations/{ab_rec_id}", json={"statut": "VALIDEE"})).status_code == 403

    # Occasionnel sans profil applicatif reçoit 404 (ne peut pas emprunter l'identité d'un technicien)
    assert (await occasionnel_client.post("/api/reclamations/", json=rec_payload)).status_code == 404

    # Technicien réussit (201) mais ne peut pas valider/rejeter le statut (403)
    rec_res = await technicien_client.post("/api/reclamations/", json=rec_payload)
    assert rec_res.status_code == 201
    rec_id = rec_res.json()["id"]
    assert (await technicien_client.put(f"/api/reclamations/{rec_id}", json={"statut": "VALIDEE"})).status_code == 403

    # Technicien ne peut pas supprimer la réclamation d'un autre (403), mais peut supprimer la sienne avant planification
    assert (await technicien_client.delete(f"/api/reclamations/{ab_rec_id}")).status_code == 403
    tmp_rec = await technicien_client.post("/api/reclamations/", json={
        "diagnostic": "Pédale abîmée temporaire",
        "velo_id": (await client.post("/api/velos/", json={
            "numero_serie": "VELO-ROLES-TMP",
            "couleur": "Noir",
            "statut": "DISPONIBLE",
            "date_acquisition": datetime.now(timezone.utc).isoformat(),
            "type_velo_id": tv_res.json()["id"],
            "station_id": station_id,
        })).json()["id"],
        "technicien_id": tech_id,
    })
    assert tmp_rec.status_code == 201
    assert (await technicien_client.delete(f"/api/reclamations/{tmp_rec.json()['id']}")).status_code == 200

    # Responsable peut valider ou rejeter une réclamation (200)
    val_res = await responsable_client.put(f"/api/reclamations/{ab_rec_id}", json={"statut": "VALIDEE"})
    assert val_res.status_code == 200
    assert val_res.json()["statut"] == "VALIDEE"

    # 4. Test Planification Réparation : RESPONSABLE seul planifie, TECHNICIEN ne peut pas créer la réparation
    rep_payload = {
        "description": "Changement du roulement",
        "cout": 30.0,
        "reclamation_id": rec_id,
        "technicien_id": tech_id,
        "statut": "EN_COURS"
    }
    # Technicien ne peut pas planifier la réparation (403)
    assert (await technicien_client.post("/api/reparations/", json=rep_payload)).status_code == 403

    # Responsable planifie la réparation (201)
    rep_res = await responsable_client.post("/api/reparations/", json=rep_payload)
    assert rep_res.status_code == 201
    rep_id = rep_res.json()["id"]

    # Une fois la réparation planifiée, le technicien ne peut plus supprimer la réclamation (409)
    assert (await technicien_client.delete(f"/api/reclamations/{rec_id}")).status_code == 409

    # Technicien peut mettre à jour le statut une fois la réparation effectuée (200)
    rep_up = await technicien_client.put(f"/api/reparations/{rep_id}", json={"statut": "TERMINEE"})
    assert rep_up.status_code == 200
    assert rep_up.json()["statut"] == "TERMINEE"
