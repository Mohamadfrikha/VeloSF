"""Validation des jetons JWT Keycloak (src.core.auth.get_current_user)."""
import time
from types import SimpleNamespace

import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from jose import jwk, jwt

from src.core import auth

ISSUER = "http://localhost:4000/realms/velosf"
KID = "test-kid"


def _rsa_pem():
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    return key.private_bytes(
        serialization.Encoding.PEM,
        serialization.PrivateFormat.PKCS8,
        serialization.NoEncryption(),
    ).decode()


PRIVATE_PEM = _rsa_pem()
OTHER_PRIVATE_PEM = _rsa_pem()


def _jwks():
    public = jwk.construct(PRIVATE_PEM, "RS256").public_key().to_dict()
    public.update({"kid": KID, "use": "sig", "alg": "RS256"})
    return {"keys": [public]}


def _request():
    return SimpleNamespace(app=SimpleNamespace(state=SimpleNamespace(jwks=_jwks())))


def _token(private_pem=PRIVATE_PEM, **overrides):
    now = int(time.time())
    claims = {
        "iss": ISSUER,
        "sub": "user-123",
        "azp": "velosf-web",
        "typ": "Bearer",
        "iat": now,
        "exp": now + 300,
        "realm_access": {"roles": ["ABONNE"]},
    }
    claims.update(overrides)
    claims = {k: v for k, v in claims.items() if v is not None}
    return jwt.encode(claims, private_pem, algorithm="RS256", headers={"kid": KID})


def _creds(token):
    return HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)


async def _expect_401(token, detail_part=None):
    with pytest.raises(HTTPException) as exc:
        await auth.get_current_user(_request(), _creds(token) if token else None)
    assert exc.value.status_code == 401
    assert "WWW-Authenticate" in exc.value.headers
    if detail_part:
        assert detail_part in exc.value.detail
    return exc.value


async def test_valid_token_returns_claims():
    payload = await auth.get_current_user(_request(), _creds(_token()))
    assert payload["sub"] == "user-123"
    assert auth.get_roles(payload) == ["ABONNE"]


async def test_missing_token_is_401():
    await _expect_401(None, "Authentification requise")


async def test_expired_token_is_401_with_expired_detail():
    now = int(time.time())
    err = await _expect_401(_token(iat=now - 900, exp=now - 600), "expiré")
    assert 'error="invalid_token"' in err.headers["WWW-Authenticate"]


async def test_token_without_exp_is_rejected():
    await _expect_401(_token(exp=None))


async def test_token_signed_with_unknown_key_is_rejected():
    await _expect_401(_token(private_pem=OTHER_PRIVATE_PEM))


async def test_wrong_issuer_is_rejected():
    await _expect_401(_token(iss="http://evil.example/realms/other"), "Émetteur")


async def test_id_token_is_rejected():
    await _expect_401(_token(typ="ID"), "Type de token")


async def test_unknown_client_is_rejected():
    await _expect_401(_token(azp="some-other-client"), "Client non autorisé")


async def test_malformed_token_is_rejected():
    await _expect_401("not-a-jwt")


async def test_dev_tokens_rejected_when_disabled(monkeypatch):
    monkeypatch.setattr(auth, "DEV_TOKENS_ENABLED", False)
    await _expect_401("test-responsable")


async def test_dev_tokens_accepted_only_when_enabled(monkeypatch):
    monkeypatch.setattr(auth, "DEV_TOKENS_ENABLED", True)
    payload = await auth.get_current_user(_request(), _creds("test-responsable"))
    assert "RESPONSABLE" in auth.get_roles(payload)


def test_is_staff():
    assert auth.is_staff({"realm_access": {"roles": ["TECHNICIEN"]}})
    assert not auth.is_staff({"realm_access": {"roles": ["ABONNE"]}})
