from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException

from src.models.fournisseur import Fournisseur
from src.schemas.fournisseur_schema import (
    FournisseurCreate,
    FournisseurUpdate
)


async def _verifier_unicite(
    session: AsyncSession,
    *,
    email: str | None = None,
    telephone: str | None = None,
    exclude_id: UUID | None = None,
):
    """Vérifie qu'aucun autre fournisseur n'utilise déjà cet email ou ce téléphone."""
    if email is not None:
        stmt = select(Fournisseur).where(func.lower(Fournisseur.email) == email.strip().lower())
        if exclude_id is not None:
            stmt = stmt.where(Fournisseur.id != exclude_id)
        if (await session.execute(stmt)).scalar_one_or_none() is not None:
            raise HTTPException(status_code=409, detail="Cet email est déjà utilisé.")

    if telephone is not None:
        stmt = select(Fournisseur).where(Fournisseur.telephone == telephone)
        if exclude_id is not None:
            stmt = stmt.where(Fournisseur.id != exclude_id)
        if (await session.execute(stmt)).scalar_one_or_none() is not None:
            raise HTTPException(status_code=409, detail="Ce numéro de téléphone est déjà utilisé.")


def _raise_integrity_conflict(err: IntegrityError):
    err_msg = str(getattr(err, "orig", err)).lower()
    if "telephone" in err_msg:
        raise HTTPException(status_code=409, detail="Ce numéro de téléphone est déjà utilisé.")
    if "email" in err_msg:
        raise HTTPException(status_code=409, detail="Cet email est déjà utilisé.")
    raise HTTPException(status_code=409, detail="Un fournisseur avec ces informations existe déjà.")


async def ajouter_fournisseur(
    arg1,
    arg2
):
    if isinstance(arg1, AsyncSession):
        session: AsyncSession = arg1
        data: FournisseurCreate = arg2
    else:
        data: FournisseurCreate = arg1
        session: AsyncSession = arg2

    payload = data.model_dump()
    if payload.get("email"):
        payload["email"] = payload["email"].strip().lower()

    await _verifier_unicite(
        session,
        email=payload.get("email"),
        telephone=payload.get("telephone"),
    )

    fournisseur = Fournisseur(**payload)

    session.add(fournisseur)

    try:
        await session.commit()
        await session.refresh(fournisseur)
        return fournisseur
    except IntegrityError as err:
        await session.rollback()
        _raise_integrity_conflict(err)


async def get_fournisseurs(session: AsyncSession):
    result = await session.execute(
        select(Fournisseur).order_by(Fournisseur.nom)
    )
    return result.scalars().all()


async def get_fournisseur_par_id(
    arg1,
    arg2 = None
):
    if isinstance(arg1, AsyncSession):
        session: AsyncSession = arg1
        fournisseur_id: UUID = arg2
    else:
        fournisseur_id: UUID = arg1
        session: AsyncSession = arg2

    result = await session.execute(
        select(Fournisseur).where(
            Fournisseur.id == fournisseur_id
        )
    )

    return result.scalar_one_or_none()


async def get_fournisseur(
    arg1,
    arg2 = None
):
    if isinstance(arg1, AsyncSession):
        session: AsyncSession = arg1
        fournisseur_id: UUID = arg2
    else:
        fournisseur_id: UUID = arg1
        session: AsyncSession = arg2

    fournisseur = await get_fournisseur_par_id(session, fournisseur_id)

    if fournisseur is None:
        raise HTTPException(
            status_code=404,
            detail="Fournisseur introuvable."
        )

    return fournisseur


async def modifier_fournisseur(
    arg1,
    arg2,
    arg3 = None
):
    if isinstance(arg1, AsyncSession):
        session: AsyncSession = arg1
        fournisseur_or_id = arg2
        data: FournisseurUpdate = arg3
    else:
        fournisseur_or_id = arg1
        data: FournisseurUpdate = arg2
        session: AsyncSession = arg3

    if isinstance(fournisseur_or_id, UUID):
        fournisseur = await get_fournisseur(session, fournisseur_or_id)
    else:
        fournisseur = fournisseur_or_id

    modifications = data.model_dump(exclude_unset=True)
    if modifications.get("email"):
        modifications["email"] = modifications["email"].strip().lower()

    await _verifier_unicite(
        session,
        email=modifications.get("email"),
        telephone=modifications.get("telephone"),
        exclude_id=fournisseur.id,
    )

    for key, value in modifications.items():
        setattr(fournisseur, key, value)

    fournisseur.date_modification = datetime.now(timezone.utc)

    try:
        await session.commit()
        await session.refresh(fournisseur)
        return fournisseur
    except IntegrityError as err:
        await session.rollback()
        _raise_integrity_conflict(err)


async def supprimer_fournisseur(
    arg1,
    arg2 = None
):
    if isinstance(arg1, AsyncSession):
        session: AsyncSession = arg1
        fournisseur_or_id = arg2
    else:
        fournisseur_or_id = arg1
        session: AsyncSession = arg2

    if isinstance(fournisseur_or_id, UUID):
        fournisseur = await get_fournisseur(session, fournisseur_or_id)
    else:
        fournisseur = fournisseur_or_id

    await session.delete(fournisseur)
    await session.commit()

    return {"message": "Fournisseur supprimé avec succès."}
