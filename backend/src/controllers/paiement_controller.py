from uuid import UUID
from decimal import Decimal
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.schemas.paiement_schema import PaiementCreate, PaiementUpdate
from src.services import paiement_service
from src.services import location_service


async def create_controller(data: PaiementCreate, session: AsyncSession):
    location = await location_service.get_by_id(session, data.location_id)
    if location is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Location introuvable"
        )
    return await paiement_service.create(session, data)


async def get_all_controller(session: AsyncSession):
    return await paiement_service.get_all(session)


async def get_controller(obj_id: UUID, session: AsyncSession):
    obj = await paiement_service.get_by_id(session, obj_id)
    if obj is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paiement introuvable"
        )
    return obj


async def get_by_location_controller(location_id: UUID, session: AsyncSession):
    location = await location_service.get_by_id(session, location_id)
    if location is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Location introuvable"
        )
    return await paiement_service.get_by_location(session, location_id)


async def rembourser_caution_controller(
    location_id: UUID,
    montant: Decimal,
    session: AsyncSession
):
    location = await location_service.get_by_id(session, location_id)
    if location is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Location introuvable"
        )
    return await paiement_service.rembourser_caution(session, location_id, montant)


async def update_controller(obj_id: UUID, data: PaiementUpdate, session: AsyncSession):
    obj = await get_controller(obj_id, session)
    return await paiement_service.update(session, obj, data)


async def delete_controller(obj_id: UUID, session: AsyncSession):
    obj = await get_controller(obj_id, session)
    await paiement_service.delete(session, obj)
    return {"message": "Paiement supprimé avec succès"}
