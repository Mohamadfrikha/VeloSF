from uuid import UUID
from decimal import Decimal
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.config.database import get_session
from src.controllers import paiement_controller
from src.core.access import ensure_location_access
from src.core.auth import get_current_user, require_roles
from src.services import location_service
from src.schemas.paiement_schema import (
    PaiementCreate,
    PaiementUpdate,
    PaiementRead
)

router = APIRouter(
    prefix="/api/paiements",
    tags=["Paiements"]
)


@router.post(
    "/",
    response_model=PaiementRead,
    status_code=status.HTTP_201_CREATED
)
async def create(
    data: PaiementCreate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("ABONNE", "UTILISATEUR_OCCASIONNEL", "RESPONSABLE", "ADMIN"))
):
    return await paiement_controller.create_controller(data, session)


@router.post(
    "/rembourser-caution/{location_id}",
    response_model=PaiementRead
)
async def rembourser_caution(
    location_id: UUID,
    montant: Decimal = Query(default=Decimal("20.000")),
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await paiement_controller.rembourser_caution_controller(
        location_id, montant, session
    )


@router.get(
    "/",
    response_model=list[PaiementRead]
)
async def get_all(
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await paiement_controller.get_all_controller(session)


@router.get(
    "/location/{location_id}",
    response_model=list[PaiementRead]
)
async def get_by_location(
    location_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user)
):
    location = await location_service.get_by_id(session, location_id)
    await ensure_location_access(session, user, location)
    return await paiement_controller.get_by_location_controller(
        location_id, session
    )


@router.get(
    "/{obj_id}",
    response_model=PaiementRead
)
async def get_one(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user)
):
    paiement = await paiement_controller.get_controller(obj_id, session)
    location = await location_service.get_by_id(session, paiement.location_id)
    await ensure_location_access(session, user, location)
    return paiement


@router.put(
    "/{obj_id}",
    response_model=PaiementRead
)
async def update(
    obj_id: UUID,
    data: PaiementUpdate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("RESPONSABLE", "ADMIN"))
):
    return await paiement_controller.update_controller(obj_id, data, session)


@router.delete(
    "/{obj_id}",
    status_code=status.HTTP_200_OK
)
async def delete(
    obj_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("ADMIN"))
):
    return await paiement_controller.delete_controller(obj_id, session)
