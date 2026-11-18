
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, jwk, JWTError

from src.config.keycloak import (
    KEYCLOAK_ISSUER,
    KEYCLOAK_CLIENT_ID
)


security = HTTPBearer()
"""oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl=f"{KEYCLOAK_ISSUER}/protocol/openid-connect/token"
)"""

async def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials = Depends(security)
    #token: str = Depends(oauth2_scheme)
):
    token = credentials.credentials

    try:
        # Récupérer le header JWT
        headers = jwt.get_unverified_header(token)
        kid = headers.get("kid")

        # Chercher la clé publique correspondante
        jwks = request.app.state.jwks

        key_data = next(
            (
                key for key in jwks["keys"]
                if key["kid"] == kid
            ),
            None
        )

        if key_data is None:
            raise HTTPException(
                status_code=401,
                detail="Clé JWT introuvable"
            )

        # Construire la clé publique
        public_key = jwk.construct(key_data).to_pem().decode("utf-8")

        # Vérifier le token
        payload = jwt.decode(
            token,
            public_key,
            algorithms=["RS256"],
            issuer=KEYCLOAK_ISSUER,
            options={
                "verify_aud": False
            }
        )

        # Vérifier le client autorisé
        if payload.get("azp") != KEYCLOAK_CLIENT_ID:
             raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token invalide ou expiré",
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
