import os

from dotenv import load_dotenv

# Charger backend/.env (sans écraser les variables déjà définies)
load_dotenv()

KEYCLOAK_URL = os.getenv("KEYCLOAK_URL", "http://localhost:4000")
KEYCLOAK_REALM = os.getenv("KEYCLOAK_REALM", "velosf")
KEYCLOAK_CLIENT_ID = os.getenv("KEYCLOAK_CLIENT_ID", "velosf-web")

if not all([KEYCLOAK_URL, KEYCLOAK_REALM, KEYCLOAK_CLIENT_ID]):
    raise ValueError("Configuration Keycloak incomplète")

KEYCLOAK_ISSUER = f"{KEYCLOAK_URL}/realms/{KEYCLOAK_REALM}"

JWKS_URL = f"{KEYCLOAK_ISSUER}/protocol/openid-connect/certs"