"""Paiement en ligne des cartes de courte durée via Stripe Checkout.

Appels directs à l'API REST de Stripe (httpx) : aucune dépendance supplémentaire.
Le paiement en ligne n'est actif que si STRIPE_SECRET_KEY est défini
(clé de test « sk_test_… » en développement).
"""
import logging
import os
from decimal import Decimal, ROUND_HALF_UP

import httpx
from dotenv import load_dotenv
from fastapi import HTTPException

load_dotenv()

logger = logging.getLogger(__name__)

STRIPE_API = "https://api.stripe.com/v1"
STRIPE_SECRET_KEY = os.getenv("STRIPE_SECRET_KEY", "").strip()
STRIPE_CURRENCY = os.getenv("STRIPE_CURRENCY", "tnd").strip().lower()
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000").rstrip("/")

# Devises à 3 décimales (le dinar tunisien se compte en millimes) et sans décimale.
_THREE_DECIMALS = {"bhd", "jod", "kwd", "omr", "tnd"}
_ZERO_DECIMALS = {"bif", "clp", "djf", "gnf", "jpy", "kmf", "krw", "mga", "pyg",
                  "rwf", "ugx", "vnd", "vuv", "xaf", "xof", "xpf"}


def is_enabled() -> bool:
    return bool(STRIPE_SECRET_KEY)


def _to_minor_units(montant: Decimal) -> int:
    if STRIPE_CURRENCY in _ZERO_DECIMALS:
        return int(montant.quantize(Decimal("1"), ROUND_HALF_UP))
    if STRIPE_CURRENCY in _THREE_DECIMALS:
        # Stripe exige un multiple de 10 pour les devises à 3 décimales.
        millimes = int((montant * 1000).quantize(Decimal("1"), ROUND_HALF_UP))
        return int(round(millimes / 10.0)) * 10
    return int((montant * 100).quantize(Decimal("1"), ROUND_HALF_UP))


def _raise_stripe_error(response: httpx.Response) -> None:
    try:
        message = response.json().get("error", {}).get("message", "")
    except ValueError:
        message = response.text[:200]
    logger.error("Stripe a refusé la requête (HTTP %s) : %s", response.status_code, message)
    raise HTTPException(
        status_code=502,
        detail=f"Le paiement en ligne est indisponible : {message or 'erreur Stripe'}"
    )


async def create_checkout_session(
    *,
    carte_id: str,
    numero_carte: str,
    email: str,
    duree_heures: int,
    montant_frais: Decimal,
    montant_garantie: Decimal,
) -> tuple[str, str]:
    """Crée une session Stripe Checkout et retourne (session_id, url)."""
    form = {
        "mode": "payment",
        "customer_email": email,
        "client_reference_id": carte_id,
        "success_url": f"{FRONTEND_URL}/carte-courte-duree?session_id={{CHECKOUT_SESSION_ID}}",
        "cancel_url": f"{FRONTEND_URL}/carte-courte-duree?paiement=annule",
        "metadata[carte_id]": carte_id,
        "metadata[numero_carte]": numero_carte,
        "metadata[duree_heures]": str(duree_heures),
        "metadata[montant_frais]": str(montant_frais),
        "metadata[montant_garantie]": str(montant_garantie),
    }
    lignes = [
        (f"Frais d'utilisation VéloSF ({duree_heures} h)", montant_frais),
        ("Garantie VéloSF (restituée au retour du vélo)", montant_garantie),
    ]
    index = 0
    for libelle, montant in lignes:
        if montant <= 0:
            continue
        form[f"line_items[{index}][quantity]"] = "1"
        form[f"line_items[{index}][price_data][currency]"] = STRIPE_CURRENCY
        form[f"line_items[{index}][price_data][unit_amount]"] = str(_to_minor_units(montant))
        form[f"line_items[{index}][price_data][product_data][name]"] = libelle
        index += 1

    if index == 0:
        raise HTTPException(status_code=400, detail="Montant à payer nul")

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(
                f"{STRIPE_API}/checkout/sessions",
                auth=(STRIPE_SECRET_KEY, ""),
                data=form,
            )
    except httpx.HTTPError as exc:
        logger.error("Stripe injoignable : %s", exc)
        raise HTTPException(status_code=503, detail="Service de paiement injoignable, réessayez plus tard")

    if response.status_code != 200:
        _raise_stripe_error(response)

    payload = response.json()
    return payload["id"], payload["url"]


async def retrieve_checkout_session(session_id: str) -> dict:
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(
                f"{STRIPE_API}/checkout/sessions/{session_id}",
                auth=(STRIPE_SECRET_KEY, ""),
            )
    except httpx.HTTPError as exc:
        logger.error("Stripe injoignable : %s", exc)
        raise HTTPException(status_code=503, detail="Service de paiement injoignable, réessayez plus tard")

    if response.status_code == 404:
        raise HTTPException(status_code=404, detail="Session de paiement introuvable")
    if response.status_code != 200:
        _raise_stripe_error(response)
    return response.json()
