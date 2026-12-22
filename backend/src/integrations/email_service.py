import asyncio
import html
import logging
import os
import secrets
import smtplib
import string
from email.message import EmailMessage

from fastapi import HTTPException

logger = logging.getLogger(__name__)

SMTP_HOST = os.getenv("SMTP_HOST", "127.0.0.1")
SMTP_PORT = int(os.getenv("SMTP_PORT", "1025"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
SMTP_USE_TLS = os.getenv("SMTP_USE_TLS", "false").lower() == "true"
SMTP_USE_SSL = os.getenv("SMTP_USE_SSL", "false").lower() == "true"
SMTP_FROM = os.getenv("SMTP_FROM", "no-reply@velosf.tn")
LOGIN_URL = os.getenv("FRONTEND_LOGIN_URL", "http://localhost:3000/login")

_UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ"
_LOWER = "abcdefghijkmnopqrstuvwxyz"
_DIGITS = "23456789"
_SYMBOLS = "@#$!%*?"
_ALL = _UPPER + _LOWER + _DIGITS + _SYMBOLS


def generate_temporary_password(length: int = 12) -> str:
    """Génère un mot de passe provisoire aléatoire respectant la politique de sécurité."""
    size = max(length, 10)
    chars = [
        secrets.choice(_UPPER),
        secrets.choice(_LOWER),
        secrets.choice(_DIGITS),
        secrets.choice(_SYMBOLS),
        *[secrets.choice(_ALL) for _ in range(size - 4)],
    ]
    secrets.SystemRandom().shuffle(chars)
    return "".join(chars)


def _send_smtp(msg: EmailMessage) -> None:
    if SMTP_USE_SSL:
        with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, timeout=10) as client:
            if SMTP_USER:
                client.login(SMTP_USER, SMTP_PASSWORD)
            client.send_message(msg)
        return

    with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=10) as client:
        if SMTP_USE_TLS:
            client.starttls()
        if SMTP_USER:
            client.login(SMTP_USER, SMTP_PASSWORD)
        client.send_message(msg)


async def send_technicien_credentials_email(
    to_email: str,
    nom_complet: str,
    temp_password: str,
    login_url: str | None = None,
) -> None:
    """Envoie par email les identifiants initiaux (login + mot de passe provisoire) au technicien."""
    target_url = login_url or LOGIN_URL
    msg = EmailMessage()
    msg["Subject"] = "VéloSF — Vos identifiants d'accès technicien"
    msg["From"] = SMTP_FROM
    msg["To"] = to_email

    text_body = (
        f"Bonjour {nom_complet},\n\n"
        "Votre compte technicien VéloSF vient d'être créé par le responsable du parc.\n\n"
        f"Identifiant (login) : {to_email}\n"
        f"Mot de passe provisoire : {temp_password}\n\n"
        "Pour des raisons de sécurité, vous devrez obligatoirement modifier ce mot de passe "
        "dès votre première connexion.\n\n"
        f"Connexion : {target_url}\n\n"
        "— L'équipe VéloSF"
    )

    safe_name = html.escape(nom_complet)
    safe_email = html.escape(to_email)
    safe_pwd = html.escape(temp_password)
    safe_url = html.escape(target_url, quote=True)

    html_body = f"""\
<!DOCTYPE html>
<html lang="fr">
  <body style="font-family:Arial,sans-serif;color:#1f2a44;line-height:1.5;background:#f7f8fa;padding:24px;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;padding:24px;">
      <h2 style="margin-top:0;color:#1f2a44;">Bienvenue sur VéloSF</h2>
      <p>Bonjour <strong>{safe_name}</strong>,</p>
      <p>Votre compte technicien vient d'être créé par le responsable du parc.</p>
      <div style="background:#f7f8fa;border:1px solid #e5e7eb;border-radius:10px;padding:16px;margin:16px 0;">
        <p style="margin:0 0 8px 0;"><strong>Identifiant (login) :</strong> {safe_email}</p>
        <p style="margin:0;"><strong>Mot de passe provisoire :</strong> <code style="font-size:15px;background:#eef2f7;padding:2px 6px;border-radius:4px;">{safe_pwd}</code></p>
      </div>
      <p style="color:#b45309;font-size:14px;">
        <strong>Important :</strong> vous devrez obligatoirement modifier ce mot de passe dès votre première connexion.
      </p>
      <p style="margin-top:20px;">
        <a href="{safe_url}" style="display:inline-block;background:#2ecc71;color:#1f2a44;text-decoration:none;font-weight:700;padding:10px 18px;border-radius:8px;">
          Se connecter à VéloSF
        </a>
      </p>
    </div>
  </body>
</html>
"""
    msg.set_content(text_body)
    msg.add_alternative(html_body, subtype="html")

    try:
        await asyncio.to_thread(_send_smtp, msg)
    except Exception as exc:
        logger.error("Impossible d'envoyer l'email au technicien %s : %s", to_email, exc)
        raise HTTPException(
            status_code=502,
            detail="Impossible d'envoyer l'email contenant les identifiants du technicien. Vérifiez le serveur SMTP.",
        )
