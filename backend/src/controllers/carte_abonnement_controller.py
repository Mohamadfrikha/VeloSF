from uuid import UUID
from decimal import Decimal
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError

from src.schemas.carte_abonnement_schema import (
    CarteAbonnementCreate,
    CarteAbonnementUpdate,
    DemandeCarteTemporaire,
    DemandeCarteTemporaireResponse,
    CarteAbonnementRead
)
from src.integrations.stripe_checkout import stripe_service
from src.models.carte_abonnement import StatutCarte
from src.services import carte_abonnement_service
from src.services import utilisateur_service


async def create_controller(data: CarteAbonnementCreate, session: AsyncSession):
    if data.utilisateur_id:
        user = await utilisateur_service.get_by_id(session, data.utilisateur_id)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Utilisateur introuvable"
            )

    if data.numero_carte:
        existing = await carte_abonnement_service.get_by_numero(session, data.numero_carte)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Ce numéro de carte existe déjà"
            )

    return await carte_abonnement_service.create(session, data)


async def demander_carte_temporaire_controller(
    data: DemandeCarteTemporaire,
    session: AsyncSession
):
    total = data.montant_frais + data.montant_garantie

    # Sans clé Stripe : comportement d'origine (paiement à la borne).
    if not stripe_service.is_enabled() or total <= 0:
        carte = await carte_abonnement_service.demander_carte_temporaire(session, data)
        return DemandeCarteTemporaireResponse(
            carte=CarteAbonnementRead.model_validate(carte),
            frais_location=data.montant_frais,
            garantie_caution=data.montant_garantie,
            total_paye=total,
            message="Carte temporaire générée avec succès. Garantie payable lors du retrait."
        )

    # Paiement en ligne : la carte reste bloquée jusqu'à confirmation du paiement.
    checkout = {}

    async def creer_session_paiement(carte):
        _, checkout["url"] = await stripe_service.create_checkout_session(
            carte_id=str(carte.id),
            numero_carte=carte.numero_carte,
            email=str(data.email),
            duree_heures=data.duree_heures,
            montant_frais=data.montant_frais,
            montant_garantie=data.montant_garantie,
        )

    carte = await carte_abonnement_service.demander_carte_temporaire(
        session,
        data,
        avant_validation=creer_session_paiement,
        statut=StatutCarte.BLOQUEE,
    )
    return DemandeCarteTemporaireResponse(
        carte=CarteAbonnementRead.model_validate(carte),
        frais_location=data.montant_frais,
        garantie_caution=data.montant_garantie,
        total_paye=total,
        message="Carte réservée : finalisez le paiement pour l'activer.",
        checkout_url=checkout["url"],
    )


async def confirmer_paiement_carte_controller(session_id: str, session: AsyncSession):
    if not stripe_service.is_enabled():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Le paiement en ligne n'est pas activé"
        )

    checkout = await stripe_service.retrieve_checkout_session(session_id)
    if checkout.get("payment_status") != "paid":
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail="Le paiement n'a pas été finalisé. Votre carte n'est pas encore active."
        )

    metadata = checkout.get("metadata") or {}
    try:
        carte_id = UUID(metadata["carte_id"])
        duree_heures = int(metadata["duree_heures"])
        frais = Decimal(metadata["montant_frais"])
        garantie = Decimal(metadata["montant_garantie"])
    except (KeyError, ValueError, ArithmeticError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Session de paiement invalide"
        )

    carte = await carte_abonnement_service.confirmer_paiement_carte(
        session, carte_id, duree_heures
    )
    return DemandeCarteTemporaireResponse(
        carte=CarteAbonnementRead.model_validate(carte),
        frais_location=frais,
        garantie_caution=garantie,
        total_paye=frais + garantie,
        message="Paiement confirmé : votre carte est active."
    )


async def get_all_controller(session: AsyncSession):
    return await carte_abonnement_service.get_all(session)


async def get_controller(obj_id: UUID, session: AsyncSession):
    obj = await carte_abonnement_service.get_by_id(session, obj_id)
    if obj is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Carte d'abonnement introuvable"
        )
    return obj


async def get_by_numero_controller(numero: str, session: AsyncSession):
    obj = await carte_abonnement_service.get_by_numero(session, numero)
    if obj is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Carte d'abonnement introuvable avec ce numéro"
        )
    return obj


async def update_controller(
    obj_id: UUID,
    data: CarteAbonnementUpdate,
    session: AsyncSession
):
    obj = await get_controller(obj_id, session)
    return await carte_abonnement_service.update(session, obj, data)


async def delete_controller(obj_id: UUID, session: AsyncSession):
    obj = await get_controller(obj_id, session)
    try:
        await carte_abonnement_service.delete(session, obj)
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Impossible de supprimer cette carte : elle est liée à des locations."
        )
    return {"message": "Carte supprimée avec succès"}
