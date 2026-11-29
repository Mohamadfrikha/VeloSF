import logging
import os

import httpx
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, jwk, JWTError, ExpiredSignatureError
from sqlalchemy.ext.asyncio import AsyncSession

from src.config.database import get_session
from src.config.keycloak import (
    KEYCLOAK_CLIENT_ID,
    KEYCLOAK_REALM,
    JWKS_URL
)

logger = logging.getLogger(__name__)

# auto_error=False : on gère nous-mêmes l'absence de token afin de toujours
# renvoyer un 401 cohérent (avec l'en-tête WWW-Authenticate) au lieu d'un 403.
security = HTTPBearer(auto_error=False)

STAFF_ROLES = {"ADMIN", "RESPONSABLE", "TECHNICIEN"}

# Jetons factices (test-responsable, demo-abonne…) : uniquement pour le
# développement local, jamais actifs par défaut.
DEV_TOKENS_ENABLED = os.getenv("AUTH_DEV_TOKENS_ENABLED", "false").lower() == "true"
if DEV_TOKENS_ENABLED:
    logger.warning(
        "AUTH_DEV_TOKENS_ENABLED=true : les jetons factices 'test-*' / 'demo-*' "
        "sont acceptés. Ne jamais activer en production."
    )

ALLOWED_AZPS = {KEYCLOAK_CLIENT_ID, "velosf-admin", "admin-cli", "account"}


def _unauthorized(detail: str, error_description: str | None = None) -> HTTPException:
    header = 'Bearer realm="velosf"'
    if error_description:
        header += f', error="invalid_token", error_description="{error_description}"'
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": header},
    )


def _dev_token_user(token: str) -> dict:
    role_part = token.replace("test-", "").replace("demo-", "").upper()
    if "OCCASIONNEL" in role_part:
        role_name = "UTILISATEUR_OCCASIONNEL"
    elif "RESPONSABLE" in role_part:
        role_name = "RESPONSABLE"
    elif "TECHNICIEN" in role_part:
        role_name = "TECHNICIEN"
    elif "ABONNE" in role_part:
        role_name = "ABONNE"
    else:
        role_name = role_part

    return {
        "sub": f"mock-{role_name.lower()}",
        "preferred_username": f"{role_name.lower()}_user",
        "email": f"{role_name.lower()}@velosf.tn",
        "azp": KEYCLOAK_CLIENT_ID,
        "typ": "Bearer",
        "realm_access": {"roles": [role_name, "default-roles-velosf"]},
    }


async def _get_signing_key(request: Request, kid: str | None) -> dict | None:
    jwks = getattr(request.app.state, "jwks", {"keys": []})
    key_data = next((k for k in jwks.get("keys", []) if k.get("kid") == kid), None)

    # Clé inconnue (rotation Keycloak ou JWKS non chargées au démarrage) :
    # recharger une fois les clés publiques.
    if key_data is None:
        try:
            async with httpx.AsyncClient(timeout=3.0) as client:
                resp = await client.get(JWKS_URL)
                if resp.status_code == 200:
                    request.app.state.jwks = resp.json()
                    key_data = next(
                        (k for k in request.app.state.jwks.get("keys", []) if k.get("kid") == kid),
                        None,
                    )
        except httpx.HTTPError as exc:
            logger.warning("Impossible de recharger les JWKS Keycloak : %s", exc)

    return key_data


async def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
):
    if credentials is None or not credentials.credentials:
        raise _unauthorized("Authentification requise")

    token = credentials.credentials

    if DEV_TOKENS_ENABLED and (token.startswith("test-") or token.startswith("demo-")):
        return _dev_token_user(token)

    try:
        headers = jwt.get_unverified_header(token)
    except JWTError:
        raise _unauthorized("Token invalide", "malformed token")

    if headers.get("alg") != "RS256":
        raise _unauthorized("Token invalide", "unsupported algorithm")

    key_data = await _get_signing_key(request, headers.get("kid"))
    if key_data is None:
        raise _unauthorized("Token invalide", "unknown signing key")

    try:
        public_key = jwk.construct(key_data).to_pem().decode("utf-8")
        payload = jwt.decode(
            token,
            public_key,
            algorithms=["RS256"],
            options={
                # L'audience Keycloak par défaut est "account" et l'émetteur
                # varie entre localhost / 127.0.0.1 : on les contrôle ci-dessous.
                "verify_aud": False,
                "verify_iss": False,
                "verify_exp": True,
                "require_exp": True,
                "require_iat": True,
                "leeway": 10,
            },
        )
    except ExpiredSignatureError:
        raise _unauthorized("Token expiré", "token expired")
    except JWTError:
        raise _unauthorized("Token invalide", "invalid signature or claims")

    # Émetteur : doit être le realm VéloSF
    iss = payload.get("iss", "")
    if not iss.rstrip("/").endswith(f"/realms/{KEYCLOAK_REALM}"):
        raise _unauthorized("Émetteur de token invalide", "invalid issuer")

    # Seuls les access tokens sont acceptés (pas les ID tokens)
    if payload.get("typ", "Bearer") != "Bearer":
        raise _unauthorized("Type de token invalide", "not an access token")

    # Client autorisé (azp)
    azp = payload.get("azp")
    if azp and azp not in ALLOWED_AZPS:
        raise _unauthorized("Client non autorisé pour ce token", "unauthorized client")

    if not payload.get("sub"):
        raise _unauthorized("Token invalide", "missing subject")

    return payload


def get_roles(user: dict) -> list[str]:
    return user.get("realm_access", {}).get("roles", [])


def is_staff(user: dict) -> bool:
    return any(role in STAFF_ROLES for role in get_roles(user))


def require_roles(*allowed_roles):

    async def role_checker(
        current_user: dict = Depends(get_current_user)
    ):
        roles = get_roles(current_user)

        if not any(role in roles for role in allowed_roles):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Vous n'avez pas la permission d'effectuer cette action"
            )

        return current_user

    return role_checker


async def get_current_db_user(
    current_user: dict = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """Profil applicatif (table utilisateurs) lié au compte Keycloak courant."""
    # Import local pour éviter un import circulaire services -> core
    from src.services import utilisateur_service

    db_user = await utilisateur_service.get_by_keycloak_id(session, current_user["sub"])
    if db_user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profil utilisateur introuvable"
        )
    if not db_user.est_actif:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Ce compte est désactivé"
        )
    return db_user
