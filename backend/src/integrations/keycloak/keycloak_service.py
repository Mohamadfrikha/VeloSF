import logging
import os
import httpx

from fastapi import HTTPException

from src.config.keycloak import KEYCLOAK_URL, KEYCLOAK_REALM, KEYCLOAK_CLIENT_ID


logger = logging.getLogger(__name__)

ADMIN_CLIENT_ID = os.getenv("KEYCLOAK_ADMIN_CLIENT_ID")
ADMIN_CLIENT_SECRET = os.getenv("KEYCLOAK_ADMIN_CLIENT_SECRET")
PUBLIC_CLIENT_ID = KEYCLOAK_CLIENT_ID
PASSWORD_RESET_REDIRECT_URI = os.getenv(
    "PASSWORD_RESET_REDIRECT_URI", "http://localhost:3000/login"
)

TOKEN_URL = (
    f"{KEYCLOAK_URL}/realms/{KEYCLOAK_REALM}"
    "/protocol/openid-connect/token"
)

ADMIN_URL = f"{KEYCLOAK_URL}/admin/realms/{KEYCLOAK_REALM}"


async def get_admin_token():
    if not ADMIN_CLIENT_ID or not ADMIN_CLIENT_SECRET:
        raise HTTPException(
            status_code=503,
            detail="Client d'administration Keycloak non configuré"
        )

    async with httpx.AsyncClient(timeout=10.0) as client:
        response = await client.post(
            TOKEN_URL,
            data={
                "grant_type": "client_credentials",
                "client_id": ADMIN_CLIENT_ID,
                "client_secret": ADMIN_CLIENT_SECRET
            }
        )

        if response.status_code != 200:
            # Détail technique dans les logs uniquement (secret invalide,
            # client absent, compte de service désactivé…)
            logger.error(
                "Token admin Keycloak refusé pour le client '%s' (HTTP %s) : %s",
                ADMIN_CLIENT_ID, response.status_code, response.text[:300]
            )
            raise HTTPException(
                status_code=503,
                detail="Ce service est momentanément indisponible. Réessayez plus tard."
            )

        return response.json()["access_token"]


def _split_name(nom_complet: str) -> tuple[str, str]:
    parts = (nom_complet or "").strip().split(" ", 1)
    return parts[0], parts[1] if len(parts) > 1 else ""


# Créer un compte Keycloak et lui affecter un rôle realm
async def create_user_with_role(
    email: str,
    nom_complet: str,
    password: str,
    role_name: str,
) -> str:
    token = await get_admin_token()
    first_name, last_name = _split_name(nom_complet)

    async with httpx.AsyncClient(timeout=10.0) as client:
        response = await client.post(
            f"{ADMIN_URL}/users",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "username": email,
                "email": email,
                "firstName": first_name,
                "lastName": last_name,
                "enabled": True,
                "emailVerified": False,
                "credentials": [
                    {
                        "type": "password",
                        "value": password,
                        "temporary": False
                    }
                ]
            }
        )

        if response.status_code == 409:
            raise HTTPException(
                status_code=409,
                detail="Un compte existe déjà avec cet email"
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

        # Rôles attribuables à cet utilisateur : cette route n'exige que les
        # droits de gestion des utilisateurs (GET /roles/{nom} exige view-realm).
        available_response = await client.get(
            f"{ADMIN_URL}/users/{keycloak_id}/role-mappings/realm/available",
            headers={"Authorization": f"Bearer {token}"}
        )
        role = None
        if available_response.status_code == 200:
            role = next(
                (r for r in available_response.json() if r.get("name") == role_name),
                None
            )

        mapping_status = None
        mapping_text = ""
        if role is not None:
            mapping_response = await client.post(
                f"{ADMIN_URL}/users/{keycloak_id}/role-mappings/realm",
                headers={"Authorization": f"Bearer {token}"},
                json=[role]
            )
            mapping_status = mapping_response.status_code
            mapping_text = mapping_response.text[:300]

        if mapping_status != 204:
            logger.error(
                "Attribution du rôle %s impossible (rôles disponibles : HTTP %s, "
                "rôle trouvé : %s, affectation : HTTP %s %s)",
                role_name, available_response.status_code, role is not None,
                mapping_status, mapping_text
            )
            # Ne pas laisser un compte sans rôle
            await client.delete(
                f"{ADMIN_URL}/users/{keycloak_id}",
                headers={"Authorization": f"Bearer {token}"}
            )

            raise HTTPException(
                status_code=502,
                detail=f"Impossible d'attribuer le rôle {role_name}"
            )

    return keycloak_id


# Créer un technicien dans Keycloak
async def create_technicien(data):
    return await create_user_with_role(
        email=data.email,
        nom_complet=data.nom_complet,
        password=data.password,
        role_name="TECHNICIEN",
    )


# Vérifier les identifiants d'un compte existant (connexion directe sur le client public)
async def verify_password(email: str, password: str) -> bool:
    async with httpx.AsyncClient(timeout=10.0) as client:
        response = await client.post(
            TOKEN_URL,
            data={
                "grant_type": "password",
                "client_id": PUBLIC_CLIENT_ID,
                "username": email,
                "password": password,
            }
        )
    return response.status_code == 200


# Supprimer un compte Keycloak (rollback d'une inscription échouée)
async def delete_user(keycloak_id: str) -> None:
    token = await get_admin_token()
    async with httpx.AsyncClient(timeout=10.0) as client:
        await client.delete(
            f"{ADMIN_URL}/users/{keycloak_id}",
            headers={"Authorization": f"Bearer {token}"}
        )


# Envoyer l'email Keycloak de réinitialisation du mot de passe.
# Retourne False si aucun compte ne correspond (sans le révéler à l'appelant).
async def send_password_reset_email(email: str) -> bool:
    token = await get_admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    async with httpx.AsyncClient(timeout=10.0) as client:
        users_response = await client.get(
            f"{ADMIN_URL}/users",
            headers=headers,
            params={"email": email, "exact": "true"}
        )
        if users_response.status_code != 200:
            raise HTTPException(
                status_code=502,
                detail="Impossible de contacter le serveur d'authentification"
            )

        users = users_response.json()
        if not users:
            return False

        params = {
            "client_id": PUBLIC_CLIENT_ID,
            "lifespan": 900,
        }
        if PASSWORD_RESET_REDIRECT_URI:
            params["redirect_uri"] = PASSWORD_RESET_REDIRECT_URI

        action_url = f"{ADMIN_URL}/users/{users[0]['id']}/execute-actions-email"
        action_response = await client.put(
            action_url, headers=headers, params=params, json=["UPDATE_PASSWORD"]
        )

        # URL de redirection non autorisée pour le client : envoyer quand même
        # l'email (l'utilisateur reviendra sur la page de connexion Keycloak).
        if action_response.status_code == 400 and "redirect_uri" in params:
            logger.warning(
                "redirect_uri %s refusée par Keycloak (%s) : envoi sans redirection. "
                "Ajoutez-la aux « Valid redirect URIs » du client %s.",
                PASSWORD_RESET_REDIRECT_URI, action_response.text[:200], PUBLIC_CLIENT_ID
            )
            params.pop("redirect_uri")
            params.pop("client_id")
            action_response = await client.put(
                action_url, headers=headers, params=params, json=["UPDATE_PASSWORD"]
            )

        if action_response.status_code not in (200, 204):
            # 500 typiquement : SMTP du realm absent ou injoignable
            logger.error(
                "Envoi de l'email de réinitialisation impossible (HTTP %s) : %s",
                action_response.status_code, action_response.text[:300]
            )
            raise HTTPException(
                status_code=502,
                detail="L'email de réinitialisation n'a pas pu être envoyé"
            )

    return True


# Modifier les informations Keycloak
async def update_technicien(keycloak_id: str, data):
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

    token = await get_admin_token()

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


# Définir un nouveau mot de passe utilisateur dans Keycloak
async def reset_user_password(
    keycloak_id: str,
    new_password: str,
    temporary: bool = False,
) -> None:
    token = await get_admin_token()

    async with httpx.AsyncClient(timeout=10.0) as client:
        response = await client.put(
            f"{ADMIN_URL}/users/{keycloak_id}/reset-password",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "type": "password",
                "value": new_password,
                "temporary": temporary,
            },
        )

        if response.status_code not in (200, 204):
            logger.error(
                "Échec de mise à jour du mot de passe Keycloak (HTTP %s) : %s",
                response.status_code,
                response.text[:300],
            )
            raise HTTPException(
                status_code=502,
                detail="Impossible de mettre à jour le mot de passe dans Keycloak",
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
