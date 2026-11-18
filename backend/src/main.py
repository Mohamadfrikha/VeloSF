from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI

from src.config.cors import add_cors_middleware
from src.config.keycloak import JWKS_URL

from src.routes.station_routes import router as station_router
from src.routes.type_velo_routes import router as type_velo_router
from src.routes.velo_routes import router as velo_router
from src.routes.fournisseur_routes import router as fournisseur_router
from src.routes.utilisateur_routes import router as utilisateur_router

from src.config.keycloak import KEYCLOAK_CLIENT_ID

@asynccontextmanager
async def lifespan(app: FastAPI):
    async with httpx.AsyncClient() as client:
        response = await client.get(JWKS_URL)
        response.raise_for_status()
        app.state.jwks = response.json()

    yield


app = FastAPI(
    title="VéloSF API",
    swagger_ui_init_oauth={
        "clientId": KEYCLOAK_CLIENT_ID,
    },
    description="API de gestion de location de vélos à Sfax",
    version="1.0.0",
    lifespan=lifespan
)

add_cors_middleware(app)
app.include_router(utilisateur_router)
app.include_router(station_router)
app.include_router(fournisseur_router)
app.include_router(type_velo_router)
app.include_router(velo_router)



@app.get("/")
async def root():
    return {"message": "Bienvenue dans VéloSF API"}