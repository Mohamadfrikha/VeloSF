import logging
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI

from src.config.cors import add_cors_middleware
from src.config.keycloak import JWKS_URL, KEYCLOAK_CLIENT_ID

from src.routes.utilisateur_routes import router as utilisateur_router
from src.routes.station_routes import router as station_router
from src.routes.fournisseur_routes import router as fournisseur_router
from src.routes.type_velo_routes import router as type_velo_router
from src.routes.velo_routes import router as velo_router
from src.routes.reclamation_routes import router as reclamation_router
from src.routes.reparation_routes import router as reparation_router
from src.routes.carte_abonnement_routes import router as carte_abonnement_router
from src.routes.location_routes import router as location_router
from src.routes.paiement_routes import router as paiement_router
from src.routes.itineraire_routes import router as itineraire_router
from src.routes.camion_routes import router as camion_router
from src.routes.mission_routes import router as mission_router
from src.routes.transfert_velo_routes import router as transfert_velo_router

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            response = await client.get(JWKS_URL)
            response.raise_for_status()
            app.state.jwks = response.json()
    except Exception as e:
        logger.warning(f"Could not load Keycloak JWKS during startup: {e}")
        app.state.jwks = {"keys": []}

    yield


app = FastAPI(
    title="VéloSF API",
    swagger_ui_init_oauth={
        "clientId": KEYCLOAK_CLIENT_ID,
    },
    description="API de gestion de location de vélos et du parc à Sfax",
    version="1.0.0",
    lifespan=lifespan
)

add_cors_middleware(app)

app.include_router(utilisateur_router)
app.include_router(station_router)
app.include_router(fournisseur_router)
app.include_router(type_velo_router)
app.include_router(velo_router)
app.include_router(reclamation_router)
app.include_router(reparation_router)
app.include_router(carte_abonnement_router)
app.include_router(location_router)
app.include_router(paiement_router)
app.include_router(itineraire_router)
app.include_router(camion_router)
app.include_router(mission_router)
app.include_router(transfert_velo_router)


@app.get("/")
async def root():
    return {"message": "Bienvenue dans VéloSF API"}
