import logging
import secrets
from collections.abc import Awaitable, Callable
from datetime import datetime, timezone, timedelta
from uuid import UUID

import httpx
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from src.integrations.keycloak import keycloak_service
from src.models.carte_abonnement import CarteAbonnement, TypeCarte, StatutCarte
from src.models.utilisateur import Utilisateur
from src.schemas.carte_abonnement_schema import (
    CarteAbonnementCreate,
    CarteAbonnementUpdate,
    DemandeCarteTemporaire
)

logger = logging.getLogger(__name__)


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


def _sans_compte_keycloak(user: Utilisateur) -> bool:
    # Identifiants générés localement : aucun compte de connexion Keycloak
    return user.keycloak_id.startswith(("temp-", "user-"))


async def _creer_compte_occasionnel(data: DemandeCarteTemporaire) -> str:
    try:
        return await keycloak_service.create_user_with_role(
            email=data.email,
            nom_complet=data.nom_complet,
            password=data.password,
            role_name="UTILISATEUR_OCCASIONNEL",
        )
    except httpx.HTTPError as exc:
        logger.error("Keycloak injoignable : %s", exc)
        raise HTTPException(
            status_code=503,
            detail="Service d'authentification indisponible, réessayez plus tard"
        )


async def demander_carte_temporaire(
    session: AsyncSession,
    data: DemandeCarteTemporaire,
    avant_validation: Callable[[CarteAbonnement], Awaitable[None]] | None = None,
    statut: StatutCarte = StatutCarte.ACTIVE,
):
    """Crée la carte temporaire (et le compte occasionnel si un mot de passe est fourni).

    `avant_validation` est appelé avant le commit (ex. création de la session de
    paiement Stripe) : en cas d'échec, rien n'est enregistré et le compte
    Keycloak créé est supprimé, ce qui permet de réessayer.
    """
    now = datetime.now(timezone.utc)
    date_fin = now + timedelta(hours=data.duree_heures)

    # Vérifier si l'utilisateur existe déjà ou le créer
    user_stmt = select(Utilisateur).where(Utilisateur.email == data.email)
    user_res = await session.execute(user_stmt)
    user = user_res.scalar_one_or_none()

    if user is None and data.cin:
        cin_res = await session.execute(select(Utilisateur).where(Utilisateur.cin == data.cin))
        if cin_res.scalar_one_or_none():
            raise HTTPException(
                status_code=409,
                detail="Un utilisateur avec ce numéro de pièce d'identité existe déjà"
            )

    keycloak_cree: str | None = None
    if data.password:
        if user is None or _sans_compte_keycloak(user):
            keycloak_cree = await _creer_compte_occasionnel(data)
        elif not await keycloak_service.verify_password(data.email, data.password):
            raise HTTPException(
                status_code=409,
                detail="Un compte existe déjà avec cet email. Saisissez son mot de passe "
                       "ou connectez-vous pour demander une carte."
            )

    async def annuler_keycloak():
        if keycloak_cree:
            try:
                await keycloak_service.delete_user(keycloak_cree)
            except Exception:  # le rollback ne doit pas masquer l'erreur d'origine
                logger.exception("Suppression du compte Keycloak %s impossible", keycloak_cree)

    try:
        if user is None:
            user = Utilisateur(
                keycloak_id=keycloak_cree or f"temp-{secrets.token_hex(8)}",
                nom_complet=data.nom_complet,
                email=data.email,
                telephone=data.telephone,
                cin=data.cin,
                est_actif=True
            )
            session.add(user)
        elif keycloak_cree:
            # Compte créé auparavant sans connexion : on le rattache à Keycloak
            user.keycloak_id = keycloak_cree
        await session.flush()

        numero_carte = generer_numero_carte(TypeCarte.TEMPORAIRE)
        carte = CarteAbonnement(
            numero_carte=numero_carte,
            type_carte=TypeCarte.TEMPORAIRE,
            statut=statut,
            date_debut=now,
            date_fin=date_fin,
            utilisateur_id=user.id
        )
        session.add(carte)
        await session.flush()

        if avant_validation is not None:
            await avant_validation(carte)

        await session.commit()
    except IntegrityError as e:
        await session.rollback()
        await annuler_keycloak()
        err_msg = str(getattr(e, "orig", e)).lower()
        if "cin" in err_msg:
            detail = "Un utilisateur avec ce numéro de pièce d'identité existe déjà"
        elif "email" in err_msg:
            detail = "Un utilisateur avec cet email existe déjà"
        else:
            detail = "Conflit d'intégrité : ces données existent déjà"
        raise HTTPException(status_code=409, detail=detail)
    except Exception:
        await session.rollback()
        await annuler_keycloak()
        raise

    await session.refresh(carte)
    return carte


async def confirmer_paiement_carte(
    session: AsyncSession,
    carte_id: UUID,
    duree_heures: int,
):
    """Active une carte temporaire dont le paiement en ligne a été confirmé."""
    carte = await get_by_id(session, carte_id)
    if carte is None or carte.type_carte != TypeCarte.TEMPORAIRE:
        raise HTTPException(status_code=404, detail="Carte temporaire introuvable")

    # Idempotent : la page de retour Stripe peut être rechargée.
    if carte.statut == StatutCarte.BLOQUEE:
        now = datetime.now(timezone.utc)
        carte.statut = StatutCarte.ACTIVE
        carte.date_debut = now
        carte.date_fin = now + timedelta(hours=duree_heures)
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
