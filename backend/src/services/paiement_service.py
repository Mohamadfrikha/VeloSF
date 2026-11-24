from uuid import UUID
from datetime import datetime, timezone
from decimal import Decimal
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.paiement import Paiement, StatutPaiement, TypePaiement
from src.schemas.paiement_schema import PaiementCreate, PaiementUpdate


async def create(session: AsyncSession, data: PaiementCreate):
    paiement = Paiement(**data.model_dump())
    if paiement.date_paiement is None:
        paiement.date_paiement = datetime.now(timezone.utc)

    session.add(paiement)
    await session.commit()
    await session.refresh(paiement)
    return paiement


async def get_all(session: AsyncSession):
    statement = select(Paiement)
    result = await session.execute(statement)
    return result.scalars().all()


async def get_by_id(session: AsyncSession, obj_id: UUID):
    statement = select(Paiement).where(Paiement.id == obj_id)
    result = await session.execute(statement)
    return result.scalar_one_or_none()


async def get_by_location(session: AsyncSession, location_id: UUID):
    statement = select(Paiement).where(Paiement.location_id == location_id)
    result = await session.execute(statement)
    return result.scalars().all()


async def rembourser_caution(session: AsyncSession, location_id: UUID, montant: Decimal = Decimal("20.000")):
    paiement = Paiement(
        montant=montant,
        type_paiement=TypePaiement.CAUTION,
        statut=StatutPaiement.REMBOURSE,
        date_paiement=datetime.now(timezone.utc),
        location_id=location_id
    )
    session.add(paiement)
    await session.commit()
    await session.refresh(paiement)
    return paiement


async def update(session: AsyncSession, paiement: Paiement, data: PaiementUpdate):
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(paiement, key, value)

    await session.commit()
    await session.refresh(paiement)
    return paiement


async def delete(session: AsyncSession, paiement: Paiement):
    await session.delete(paiement)
    await session.commit()
