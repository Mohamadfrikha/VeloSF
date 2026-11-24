
import os
import httpx

from fastapi import HTTPException

from src.config.keycloak import KEYCLOAK_URL, KEYCLOAK_REALM


ADMIN_CLIENT_ID = os.getenv("KEYCLOAK_ADMIN_CLIENT_ID")
ADMIN_CLIENT_SECRET = os.getenv("KEYCLOAK_ADMIN_CLIENT_SECRET")

TOKEN_URL = (
    f"{KEYCLOAK_URL}/realms/{KEYCLOAK_REALM}"
    "/protocol/openid-connect/token"
)

ADMIN_URL = f"{KEYCLOAK_URL}/admin/realms/{KEYCLOAK_REALM}"


async def get_admin_token():
    async with httpx.AsyncClient() as client:
        response = await client.post(
            TOKEN_URL,
            data={
                "grant_type": "client_credentials",
                "client_id": ADMIN_CLIENT_ID,
                "client_secret": ADMIN_CLIENT_SECRET
            }
        )

        if response.status_code != 200:
            raise HTTPException(
                status_code=502,
                detail="Impossible d'obtenir le token Keycloak Admin"
            )

        return response.json()["access_token"]


# Créer un technicien dans Keycloak
async def create_technicien(data):
    token = await get_admin_token()

    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{ADMIN_URL}/users",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "username": data.email,
                "email": data.email,
                "firstName": data.nom_complet,
                "enabled": True,
                "emailVerified": False,
                "credentials": [
                    {
                        "type": "password",
                        "value": data.password,
                        "temporary": False
                    }
                ]
            }
        )

        if response.status_code != 201:
            raise HTTPException(
                status_code=400,
                detail=f"Erreur Keycloak: {response.text}"
            )

        location = response.headers.get("Location")

        if not location:
            raise HTTPException(
                status_code=502,
                detail="Keycloak n'a pas retourné l'identifiant utilisateur"
            )

        keycloak_id = location.rstrip("/").split("/")[-1]

        # Récupérer le rôle TECHNICIEN
        role_response = await client.get(
            f"{ADMIN_URL}/roles/TECHNICIEN",
            headers={"Authorization": f"Bearer {token}"}
        )
        role_response.raise_for_status()

        role = role_response.json()

        # Affecter le rôle à l'utilisateur
        mapping_response = await client.post(
            f"{ADMIN_URL}/users/{keycloak_id}/role-mappings/realm",
            headers={"Authorization": f"Bearer {token}"},
            json=[role]
        )

        if mapping_response.status_code != 204:
            # Supprimer le compte si l'affectation du rôle échoue
            await client.delete(
                f"{ADMIN_URL}/users/{keycloak_id}",
                headers={"Authorization": f"Bearer {token}"}
            )

            raise HTTPException(
                status_code=502,
                detail="Impossible d'attribuer le rôle TECHNICIEN"
            )

    return keycloak_id


# Modifier les informations Keycloak
async def update_technicien(keycloak_id: str, data):
    token = await get_admin_token()

    payload = {}

    if data.nom_complet is not None:
        payload["firstName"] = data.nom_complet

    if data.email is not None:
        payload["email"] = data.email
        payload["username"] = data.email

    if data.est_actif is not None:
        payload["enabled"] = data.est_actif

    if not payload:
        return

    async with httpx.AsyncClient() as client:
        response = await client.put(
            f"{ADMIN_URL}/users/{keycloak_id}",
            headers={"Authorization": f"Bearer {token}"},
            json=payload
        )

        if response.status_code != 204:
            raise HTTPException(
                status_code=502,
                detail=f"Erreur modification Keycloak: {response.text}"
            )


# Supprimer un utilisateur Keycloak
async def delete_technicien(keycloak_id: str):
    token = await get_admin_token()

    async with httpx.AsyncClient() as client:
        response = await client.delete(
            f"{ADMIN_URL}/users/{keycloak_id}",
            headers={"Authorization": f"Bearer {token}"}
        )

        if response.status_code not in (204,):
            raise HTTPException(
                status_code=502,
                detail="Impossible de supprimer le technicien dans Keycloak"
            )


# Récupérer les membres du rôle TECHNICIEN
async def get_techniciens():
    token = await get_admin_token()

    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{ADMIN_URL}/roles/TECHNICIEN/users",
            headers={"Authorization": f"Bearer {token}"},
            params={"max": 1000}
        )

        if response.status_code != 200:
            raise HTTPException(
                status_code=502,
                detail="Impossible de récupérer les techniciens depuis Keycloak"
            )

        return response.json()
