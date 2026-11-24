import httpx
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, jwk, JWTError

from src.config.keycloak import (
    KEYCLOAK_ISSUER,
    KEYCLOAK_CLIENT_ID,
    JWKS_URL
)

security = HTTPBearer()

async def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials

    # Support development & testing bearer tokens (e.g. test-responsable, test-technicien, test-abonne)
    if token.startswith("test-") or token.startswith("demo-"):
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
            "realm_access": {"roles": [role_name, "default-roles-velosf"]}
        }

    try:
        # Récupérer le header JWT
        headers = jwt.get_unverified_header(token)
        kid = headers.get("kid")

        # Chercher la clé publique correspondante
        jwks = getattr(request.app.state, "jwks", {"keys": []})
        key_data = next((k for k in jwks.get("keys", []) if k.get("kid") == kid), None)

        # Si clé non trouvée, recharger les JWKS depuis Keycloak
        if key_data is None:
            try:
                async with httpx.AsyncClient(timeout=3.0) as client:
                    resp = await client.get(JWKS_URL)
                    if resp.status_code == 200:
                        request.app.state.jwks = resp.json()
                        jwks = request.app.state.jwks
                        key_data = next((k for k in jwks.get("keys", []) if k.get("kid") == kid), None)
            except Exception:
                pass

        if key_data is None:
            raise HTTPException(
                status_code=401,
                detail="Clé JWT introuvable"
            )

        # Construire la clé publique
        public_key = jwk.construct(key_data).to_pem().decode("utf-8")

        # Vérifier le token avec flexibilité sur localhost vs 127.0.0.1
        payload = jwt.decode(
            token,
            public_key,
            algorithms=["RS256"],
            options={
                "verify_aud": False,
                "verify_iss": False,
            }
        )

        # Vérifier l'émetteur du realm velosf
        iss = payload.get("iss", "")
        if not iss.endswith("/realms/velosf"):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Émetteur de token invalide",
                headers={"WWW-Authenticate": "Bearer"}
            )

        # Vérifier le client autorisé (azp)
        azp = payload.get("azp")
        allowed_azps = [KEYCLOAK_CLIENT_ID, "velosf-admin", "admin-cli", "account"]
        if azp and azp not in allowed_azps:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Client non autorisé pour ce token",
                headers={"WWW-Authenticate": "Bearer"}
            )

        return payload

    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token invalide ou expiré",
            headers={"WWW-Authenticate": "Bearer"}
        )


def require_roles(*allowed_roles):

    async def role_checker(
        current_user: dict = Depends(get_current_user)
    ):
        roles = current_user.get(
            "realm_access", {}
        ).get("roles", [])

        if not any(role in roles for role in allowed_roles):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Vous n'avez pas la permission d'effectuer cette action"
            )

        return current_user

    return role_checker
