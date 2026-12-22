from datetime import datetime, timezone
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.station import Station
from src.models.velo import StatutVelo, Velo
from src.schemas.velo_schema import VeloCreate, VeloUpdate

DOCKED_EXCLUDED_STATUTS = (StatutVelo.RETIRE, StatutVelo.LOUE)


async def _verifier_capacite_station(
    session: AsyncSession,
    station_id: UUID | None,
    statut: StatutVelo | str,
    exclude_velo_id: UUID | None = None,
) -> None:
    """Vérifie qu'une station dispose encore d'au moins une borne libre pour y placer un vélo."""
    if station_id is None:
        return
    statut_val = StatutVelo(statut) if isinstance(statut, str) else statut
    if statut_val in DOCKED_EXCLUDED_STATUTS:
        return

    station_res = await session.execute(
        select(Station).where(Station.id == station_id)
    )
    station = station_res.scalar_one_or_none()
    if not station:
        raise HTTPException(
            status_code=404,
            detail="Station introuvable.",
        )

    count_stmt = (
        select(func.count())
        .select_from(Velo)
        .where(
            Velo.station_id == station_id,
            Velo.statut.notin_(DOCKED_EXCLUDED_STATUTS),
        )
    )
    if exclude_velo_id is not None:
        count_stmt = count_stmt.where(Velo.id != exclude_velo_id)

    docked_count = (await session.execute(count_stmt)).scalar_one()
    if docked_count >= station.capacite:
        raise HTTPException(
            status_code=409,
            detail=(
                f"Capacité de la station « {station.nom} » atteinte "
                f"({docked_count}/{station.capacite} places occupées)."
            ),
        )


async def ajouter_velo(arg1, arg2):
    if isinstance(arg1, AsyncSession):
        session: AsyncSession = arg1
        data: VeloCreate = arg2
    else:
        data: VeloCreate = arg1
        session: AsyncSession = arg2

    await _verifier_capacite_station(session, data.station_id, data.statut)

    velo = Velo(**data.model_dump())

    session.add(velo)

    try:
        await session.commit()
        await session.refresh(velo)
        return velo
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=409,
            detail="Numéro de série déjà utilisé ou référence invalide."
        )


async def get_velos(session: AsyncSession):
    result = await session.execute(
        select(Velo).order_by(Velo.numero_serie)
    )
    return result.scalars().all()


async def get_velo_by_id(session: AsyncSession, velo_id: UUID):
    result = await session.execute(
        select(Velo).where(Velo.id == velo_id)
    )
    return result.scalar_one_or_none()


async def get_velo(arg1, arg2):
    if isinstance(arg1, AsyncSession):
        session: AsyncSession = arg1
        velo_id: UUID = arg2
    else:
        velo_id: UUID = arg1
        session: AsyncSession = arg2

    result = await session.execute(
        select(Velo).where(Velo.id == velo_id)
    )

    velo = result.scalar_one_or_none()

    if not velo:
        raise HTTPException(
            status_code=404,
            detail="Vélo introuvable."
        )

    return velo


async def modifier_velo(
    arg1,
    arg2,
    arg3 = None
):
    if isinstance(arg1, AsyncSession):
        session: AsyncSession = arg1
        velo_or_id = arg2
        data: VeloUpdate = arg3
    else:
        velo_or_id = arg1
        data: VeloUpdate = arg2
        session: AsyncSession = arg3

    if isinstance(velo_or_id, UUID):
        velo = await get_velo(velo_or_id, session)
    else:
        velo = velo_or_id

    modifications = data.model_dump(exclude_unset=True)

    target_station_id = modifications.get("station_id", velo.station_id)
    target_statut = modifications.get("statut", velo.statut)
    was_docked_here = (
        velo.station_id == target_station_id
        and velo.statut not in DOCKED_EXCLUDED_STATUTS
    )
    if target_station_id is not None and not was_docked_here:
        await _verifier_capacite_station(
            session,
            target_station_id,
            target_statut,
            exclude_velo_id=velo.id,
        )

    for key, value in modifications.items():
        setattr(velo, key, value)

    velo.date_modification = datetime.now(timezone.utc)

    try:
        await session.commit()
        await session.refresh(velo)
        return velo
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=409,
            detail="Modification impossible : données invalides."
        )


async def supprimer_velo(arg1, arg2 = None):
    if isinstance(arg1, AsyncSession):
        session: AsyncSession = arg1
        velo_or_id = arg2
    else:
        velo_or_id = arg1
        session: AsyncSession = arg2

    if isinstance(velo_or_id, UUID):
        velo = await get_velo(velo_or_id, session)
    else:
        velo = velo_or_id

    await session.delete(velo)

    try:
        await session.commit()
        return {"message": "Vélo supprimé avec succès."}
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=409,
            detail="Impossible de supprimer ce vélo car il est lié à d'autres opérations."
        )
