from uuid import UUID
from fastapi import APIRouter, Depends, Path, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.config.database import get_session
from src.controllers import carte_abonnement_controller
from src.core.access import ensure_carte_access
from src.core.auth import get_current_db_user, get_current_user, require_roles
from src.services import carte_abonnement_service
from src.schemas.carte_abonnement_schema import (
    CarteAbonnementCreate,
    CarteAbonnementUpdate,
    CarteAbonnementRead,
    DemandeCarteTemporaire,
    DemandeCarteTemporaireResponse
)

router = APIRouter(
    prefix="/api/cartes",
    tags=["Cartes d'abonnement"]
)


# Demander une carte temporaire (accessible à tout utilisateur / public)
@router.post(
    "/temporaire",
    response_model=DemandeCarteTemporaireResponse,
    status_code=status.HTTP_201_CREATED
)
async def demander_carte_temporaire(
    data: DemandeCarteTemporaire,
    session: AsyncSession = Depends(get_session)
):
    return await carte_abonnement_controller.demander_carte_temporaire_controller(
        data, session
    )


# Confirmer le paiement Stripe d'une carte temporaire (retour de Stripe Checkout, public)
@router.get(
    "/temporaire/paiement/{session_id}",
    response_model=DemandeCarteTemporaireResponse
)
async def confirmer_paiement_carte_temporaire(
    session_id: str = Path(pattern=r"^cs_[A-Za-z0-9_]{1,250}$"),
    session: AsyncSession = Depends(get_session)
):
    return await carte_abonnement_controller.confirmer_paiement_carte_controller(
        session_id, session
    )


# Créer une carte (ADMIN ou RESPONSABLE)
@router.post(
    "/",
    response_model=CarteAbonnementRead,
    status_code=status.HTTP_201_CREATED
)
async def create(
    data: CarteAbonnementCreate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("ADMIN", "RESPONSABLE"))
):
    return await carte_abonnement_controller.create_controller(data, session)


# Consulter toutes les cartes (ADMIN, RESPONSABLE)
@router.get("", response_model=list[CarteAbonnementRead], include_in_schema=False)
@router.get(
    "/",
    response_model=list[CarteAbonnementRead]
)
async def get_all(
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("ADMIN", "RESPONSABLE"))
):
    return await carte_abonnement_controller.get_all_controller(session)


# Mes cartes (abonné / occasionnel connecté)
@router.get(
    "/mes-cartes",
    response_model=list[CarteAbonnementRead]
)
async def get_mes_cartes(
    session: AsyncSession = Depends(get_session),
    db_user=Depends(get_current_db_user)
):
    return await carte_abonnement_service.get_by_utilisateur(session, db_user.id)


# Consulter par numéro de carte (le titulaire ou le personnel)
@router.get(
    "/numero/{numero_carte}",
    response_model=CarteAbonnementRead
)
async def get_by_numero(
    numero_carte: str,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user)
):
    carte = await carte_abonnement_controller.get_by_numero_controller(
        numero_carte, session
    )
    await ensure_carte_access(session, user, carte)
    return carte


# Consulter une carte par ID (le titulaire ou le personnel)
@router.get(
    "/{obj_id}",
    response_model=CarteAbonnementRead
)
async def get_one(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user)
):
    carte = await carte_abonnement_controller.get_controller(obj_id, session)
    await ensure_carte_access(session, user, carte)
    return carte


# Mettre à jour une carte
@router.put(
    "/{obj_id}",
    response_model=CarteAbonnementRead
)
async def update(
    obj_id: UUID,
    data: CarteAbonnementUpdate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("ADMIN", "RESPONSABLE"))
):
    return await carte_abonnement_controller.update_controller(
        obj_id, data, session
    )


# Supprimer une carte
@router.delete(
    "/{obj_id}",
    status_code=status.HTTP_200_OK
)
async def delete(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("ADMIN"))
):
    return await carte_abonnement_controller.delete_controller(
        obj_id, session
    )
