from uuid import UUID
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.etape_itineraire import EtapeItineraire
from src.models.itineraire import Itineraire
from src.schemas.itineraire_schema import EtapeItineraireBase, ItineraireCreate, ItineraireUpdate


def _add_etapes(session: AsyncSession, itineraire_id: UUID, etapes: list[EtapeItineraireBase]):
    for idx, etape_data in enumerate(sorted(etapes, key=lambda e: e.ordre), start=1):
        payload = etape_data.model_dump()
        payload["ordre"] = idx
        session.add(EtapeItineraire(**payload, itineraire_id=itineraire_id))


async def create(session: AsyncSession, data: ItineraireCreate):
    itineraire = Itineraire(**data.model_dump(exclude={"etapes"}))
    session.add(itineraire)
    await session.flush()

    if data.etapes:
        _add_etapes(session, itineraire.id, data.etapes)

    await session.commit()
    await session.refresh(itineraire)
    return itineraire


async def get_all(session: AsyncSession):
    statement = select(Itineraire)
    result = await session.execute(statement)
    return result.scalars().all()


async def get_by_id(session: AsyncSession, obj_id: UUID):
    statement = select(Itineraire).where(Itineraire.id == obj_id)
    result = await session.execute(statement)
    return result.scalar_one_or_none()


async def get_etapes_by_itineraire(session: AsyncSession, itineraire_id: UUID):
    statement = (
        select(EtapeItineraire)
        .where(EtapeItineraire.itineraire_id == itineraire_id)
        .order_by(EtapeItineraire.ordre)
    )
    result = await session.execute(statement)
    return result.scalars().all()


async def get_etapes_map(session: AsyncSession, itineraire_ids: list[UUID]):
    if not itineraire_ids:
        return {}
    statement = (
        select(EtapeItineraire)
        .where(EtapeItineraire.itineraire_id.in_(itineraire_ids))
        .order_by(EtapeItineraire.ordre)
    )
    result = await session.execute(statement)
    grouped: dict[UUID, list[EtapeItineraire]] = {}
    for etape in result.scalars().all():
        grouped.setdefault(etape.itineraire_id, []).append(etape)
    return grouped


async def update(session: AsyncSession, itineraire: Itineraire, data: ItineraireUpdate):
    update_data = data.model_dump(exclude_unset=True, exclude={"etapes"})
    for key, value in update_data.items():
        setattr(itineraire, key, value)

    if "etapes" in data.model_fields_set and data.etapes is not None:
        existing = await get_etapes_by_itineraire(session, itineraire.id)
        for item in existing:
            await session.delete(item)
        await session.flush()
        _add_etapes(session, itineraire.id, data.etapes)

    await session.commit()
    await session.refresh(itineraire)
    return itineraire


async def delete(session: AsyncSession, itineraire: Itineraire):
    existing = await get_etapes_by_itineraire(session, itineraire.id)
    for item in existing:
        await session.delete(item)
    await session.delete(itineraire)
    await session.commit()
