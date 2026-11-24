import secrets
from datetime import datetime, timezone, timedelta
from uuid import UUID
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.carte_abonnement import CarteAbonnement, TypeCarte, StatutCarte
from src.models.utilisateur import Utilisateur
from src.schemas.carte_abonnement_schema import (
    CarteAbonnementCreate,
    CarteAbonnementUpdate,
    DemandeCarteTemporaire
)


def generer_numero_carte(type_carte: TypeCarte) -> str:
    prefix = "CARD-AB" if type_carte == TypeCarte.ABONNEMENT else "CARD-TEMP"
    token = secrets.token_hex(3).upper()
    return f"{prefix}-{token}"


async def create(session: AsyncSession, data: CarteAbonnementCreate):
    dump = data.model_dump(exclude_unset=True)
    if "numero_carte" not in dump or not dump["numero_carte"]:
        dump["numero_carte"] = generer_numero_carte(data.type_carte)

    if "date_debut" not in dump or dump["date_debut"] is None:
        dump["date_debut"] = datetime.now(timezone.utc)

    if ("date_fin" not in dump or dump["date_fin"] is None) and data.type_carte == TypeCarte.ABONNEMENT:
        dump["date_fin"] = dump["date_debut"] + timedelta(days=365)

    carte = CarteAbonnement(**dump)
    session.add(carte)
    await session.commit()
    await session.refresh(carte)
    return carte


async def demander_carte_temporaire(session: AsyncSession, data: DemandeCarteTemporaire):
    now = datetime.now(timezone.utc)
    date_fin = now + timedelta(hours=data.duree_heures)

    # Vérifier si l'utilisateur existe déjà ou le créer
    user_stmt = select(Utilisateur).where(Utilisateur.email == data.email)
    user_res = await session.execute(user_stmt)
    user = user_res.scalar_one_or_none()

    if user is None:
        user = Utilisateur(
            keycloak_id=f"temp-{secrets.token_hex(8)}",
            nom_complet=data.nom_complet,
            email=data.email,
            telephone=data.telephone,
            cin=data.cin,
            est_actif=True
        )
        session.add(user)
        await session.flush()

    numero_carte = generer_numero_carte(TypeCarte.TEMPORAIRE)
    carte = CarteAbonnement(
        numero_carte=numero_carte,
        type_carte=TypeCarte.TEMPORAIRE,
        statut=StatutCarte.ACTIVE,
        date_debut=now,
        date_fin=date_fin,
        utilisateur_id=user.id
    )
    session.add(carte)
    await session.commit()
    await session.refresh(carte)
    return carte


async def get_all(session: AsyncSession):
    statement = select(CarteAbonnement)
    result = await session.execute(statement)
    return result.scalars().all()


async def get_by_id(session: AsyncSession, obj_id: UUID):
    statement = select(CarteAbonnement).where(CarteAbonnement.id == obj_id)
    result = await session.execute(statement)
    return result.scalar_one_or_none()


async def get_by_numero(session: AsyncSession, numero: str):
    statement = select(CarteAbonnement).where(CarteAbonnement.numero_carte == numero)
    result = await session.execute(statement)
    return result.scalar_one_or_none()


async def get_by_utilisateur(session: AsyncSession, utilisateur_id: UUID):
    statement = select(CarteAbonnement).where(CarteAbonnement.utilisateur_id == utilisateur_id)
    result = await session.execute(statement)
    return result.scalars().all()


async def update(
    session: AsyncSession,
    carte: CarteAbonnement,
    data: CarteAbonnementUpdate
):
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(carte, key, value)

    await session.commit()
    await session.refresh(carte)
    return carte


async def delete(session: AsyncSession, carte: CarteAbonnement):
    await session.delete(carte)
    await session.commit()
