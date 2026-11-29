"""Contrôles d'appartenance des ressources (cartes, locations, paiements).

Le personnel (ADMIN, RESPONSABLE, TECHNICIEN) accède à toutes les ressources ;
un abonné ou un utilisateur occasionnel n'accède qu'aux siennes.
"""
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.auth import is_staff
from src.models.carte_abonnement import CarteAbonnement
from src.models.location import Location
from src.services import carte_abonnement_service, utilisateur_service

FORBIDDEN_DETAIL = "Vous n'avez pas accès à cette ressource"


async def _current_db_user_id(session: AsyncSession, current_user: dict):
    db_user = await utilisateur_service.get_by_keycloak_id(session, current_user.get("sub"))
    return db_user.id if db_user else None


async def ensure_carte_access(
    session: AsyncSession,
    current_user: dict,
    carte: CarteAbonnement | None,
) -> None:
    if carte is None or is_staff(current_user):
        return
    user_id = await _current_db_user_id(session, current_user)
    if user_id is None or carte.utilisateur_id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=FORBIDDEN_DETAIL)


async def ensure_location_access(
    session: AsyncSession,
    current_user: dict,
    location: Location | None,
) -> None:
    if location is None or is_staff(current_user):
        return
    carte = await carte_abonnement_service.get_by_id(session, location.carte_id)
    if carte is None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=FORBIDDEN_DETAIL)
    await ensure_carte_access(session, current_user, carte)
