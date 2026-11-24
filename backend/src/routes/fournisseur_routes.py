from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.config.database import get_session
from src.controllers import fournisseur_controller
from src.schemas.fournisseur_schema import (
    FournisseurCreate,
    FournisseurUpdate,
    FournisseurRead
)
from src.core.auth import require_roles


router = APIRouter(
    prefix="/api/fournisseurs",
    tags=["Fournisseurs"]
)


@router.post(
    "/",
    response_model=FournisseurRead,
    status_code=status.HTTP_201_CREATED
)
async def ajouter(
    data: FournisseurCreate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("ADMIN", "RESPONSABLE"))
):
    return await fournisseur_controller.ajouter_fournisseur(
        data, session
    )


@router.get(
    "/",
    response_model=list[FournisseurRead]
)
async def lister(
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("ADMIN", "RESPONSABLE"))
):
    return await fournisseur_controller.get_fournisseurs(session)


@router.get(
    "/{fournisseur_id}",
    response_model=FournisseurRead
)
async def consulter(
    fournisseur_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("ADMIN", "RESPONSABLE"))
):
    return await fournisseur_controller.get_fournisseur(
        fournisseur_id, session
    )


@router.put(
    "/{fournisseur_id}",
    response_model=FournisseurRead
)
async def modifier(
    fournisseur_id: UUID,
    data: FournisseurUpdate,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("ADMIN", "RESPONSABLE"))
):
    return await fournisseur_controller.modifier_fournisseur(
        fournisseur_id, data, session
    )


@router.delete(
    "/{fournisseur_id}"
)
async def supprimer(
    fournisseur_id: UUID,
    session: AsyncSession = Depends(get_session),
    user=Depends(require_roles("ADMIN", "RESPONSABLE"))
):
    return await fournisseur_controller.supprimer_fournisseur(
        fournisseur_id, session
    )
