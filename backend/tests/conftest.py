from typing import AsyncGenerator
import pytest
import pytest_asyncio
from fastapi import Request
from sqlmodel import SQLModel
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.pool import StaticPool
import httpx

from src.main import app
from src.config.database import get_session
from src.core.auth import get_current_user
from src.models import *  # Register all models


@pytest_asyncio.fixture
async def test_engine():
    engine = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        echo=False
    )
    async with engine.begin() as conn:
        await conn.run_sync(SQLModel.metadata.create_all)

    yield engine

    await engine.dispose()


@pytest_asyncio.fixture
async def session(test_engine) -> AsyncGenerator[AsyncSession, None]:
    session_factory = async_sessionmaker(
        bind=test_engine,
        class_=AsyncSession,
        expire_on_commit=False
    )
    async with session_factory() as sess:
        yield sess
        await sess.rollback()
        await sess.close()


# ============================================================
# Les 4 Profils Keycloak selon le Cahier des Charges & Backlog
# ============================================================

RESPONSABLE_DICT = {
    "sub": "845017c5-c40f-4f4b-8f5a-8d51608ec961",
    "email": "responsable@velosf.tn",
    "preferred_username": "ahmed_responsable",
    "realm_access": {
        "roles": ["RESPONSABLE"]
    }
}

TECHNICIEN_DICT = {
    "sub": "0edf98ab-477e-4f5a-9aa6-a65d5453c775",
    "email": "technicien@velosf.tn",
    "preferred_username": "mohamed_technicien",
    "realm_access": {
        "roles": ["TECHNICIEN"]
    }
}

ABONNE_DICT = {
    "sub": "0d4fb5c1-6865-459a-8d49-a525f188fa58",
    "email": "abonne@velosf.tn",
    "preferred_username": "ali_abonne",
    "realm_access": {
        "roles": ["ABONNE"]
    }
}

OCCASIONNEL_DICT = {
    "sub": "9c123456-789a-bcde-f012-3456789abcde",
    "email": "occasionnel@velosf.tn",
    "preferred_username": "client_occasionnel",
    "realm_access": {
        "roles": ["UTILISATEUR_OCCASIONNEL"]
    }
}

SUPERADMIN_DICT = {
    "sub": "test-superadmin-keycloak-id",
    "email": "superadmin@velosf.tn",
    "preferred_username": "superadmin",
    "realm_access": {
        "roles": ["ADMIN", "RESPONSABLE", "TECHNICIEN", "ABONNE", "UTILISATEUR_OCCASIONNEL"]
    }
}


@pytest.fixture
def default_user():
    return SUPERADMIN_DICT


@pytest.fixture
def responsable_user():
    return RESPONSABLE_DICT


@pytest.fixture
def technicien_user():
    return TECHNICIEN_DICT


@pytest.fixture
def abonne_user():
    return ABONNE_DICT


@pytest.fixture
def occasionnel_user():
    return OCCASIONNEL_DICT


# Base Client Fixture Setup
@pytest_asyncio.fixture(autouse=True)
async def setup_dependencies(session: AsyncSession):
    async def override_get_session():
        yield session

    async def override_get_current_user(request: Request):
        auth_header = request.headers.get("Authorization", "")
        if "test-responsable" in auth_header:
            return RESPONSABLE_DICT
        elif "test-technicien" in auth_header:
            return TECHNICIEN_DICT
        elif "test-abonne" in auth_header:
            return ABONNE_DICT
        elif "test-occasionnel" in auth_header:
            return OCCASIONNEL_DICT
        # Par défaut : superadmin (tous les rôles)
        return SUPERADMIN_DICT

    app.dependency_overrides[get_session] = override_get_session
    app.dependency_overrides[get_current_user] = override_get_current_user

    yield

    app.dependency_overrides.clear()


@pytest_asyncio.fixture
async def client() -> AsyncGenerator[httpx.AsyncClient, None]:
    transport = httpx.ASGITransport(app=app)
    headers = {"Authorization": "Bearer test-admin"}
    async with httpx.AsyncClient(transport=transport, base_url="http://test", headers=headers) as c:
        yield c


@pytest_asyncio.fixture
async def responsable_client() -> AsyncGenerator[httpx.AsyncClient, None]:
    transport = httpx.ASGITransport(app=app)
    headers = {"Authorization": "Bearer test-responsable"}
    async with httpx.AsyncClient(transport=transport, base_url="http://test", headers=headers) as c:
        yield c


@pytest_asyncio.fixture
async def technicien_client() -> AsyncGenerator[httpx.AsyncClient, None]:
    transport = httpx.ASGITransport(app=app)
    headers = {"Authorization": "Bearer test-technicien"}
    async with httpx.AsyncClient(transport=transport, base_url="http://test", headers=headers) as c:
        yield c


@pytest_asyncio.fixture
async def abonne_client() -> AsyncGenerator[httpx.AsyncClient, None]:
    transport = httpx.ASGITransport(app=app)
    headers = {"Authorization": "Bearer test-abonne"}
    async with httpx.AsyncClient(transport=transport, base_url="http://test", headers=headers) as c:
        yield c


@pytest_asyncio.fixture
async def occasionnel_client() -> AsyncGenerator[httpx.AsyncClient, None]:
    transport = httpx.ASGITransport(app=app)
    headers = {"Authorization": "Bearer test-occasionnel"}
    async with httpx.AsyncClient(transport=transport, base_url="http://test", headers=headers) as c:
        yield c
