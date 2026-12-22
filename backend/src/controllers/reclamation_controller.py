from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError

from src.core.auth import get_roles, is_staff
from src.schemas.reclamation_schema import ReclamationCreate, ReclamationUpdate
from src.services import reclamation_service
from src.services import velo_service, utilisateur_service


async def create_controller(
    data: ReclamationCreate,
    session: AsyncSession,
    current_user: dict | None = None,
):
    # Vérifier existence du vélo
    velo = await velo_service.get_velo_by_id(session, data.velo_id)
    if velo is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vélo introuvable"
        )

    # Un client (ou un appel sans technicien_id) signe la réclamation avec son propre profil
    if current_user and (not is_staff(current_user) or data.technicien_id is None):
        db_user = await utilisateur_service.get_by_keycloak_id(session, current_user["sub"])
        if db_user is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Profil utilisateur introuvable"
            )
        if not db_user.est_actif:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Ce compte est désactivé"
            )
        data = data.model_copy(update={"technicien_id": db_user.id})

    if data.technicien_id is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Auteur de la réclamation requis"
        )

    # Vérifier existence de l'utilisateur / technicien
    tech = await utilisateur_service.get_by_id(session, data.technicien_id)
    if tech is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur introuvable"
        )

    return await reclamation_service.create(session, data)


async def get_all_controller(session: AsyncSession):
    return await reclamation_service.get_all(session)


async def get_controller(obj_id: UUID, session: AsyncSession):
    obj = await reclamation_service.get_by_id(session, obj_id)
    if obj is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Réclamation introuvable"
        )
    return obj


async def update_controller(
    obj_id: UUID,
    data: ReclamationUpdate,
    session: AsyncSession,
    current_user: dict | None = None,
):
    if current_user and data.statut is not None:
        roles = get_roles(current_user)
        if not any(role in roles for role in ("RESPONSABLE", "ADMIN")):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Seul le responsable peut valider ou rejeter une réclamation"
            )
    obj = await get_controller(obj_id, session)
    return await reclamation_service.update(session, obj, data)


async def delete_controller(
    obj_id: UUID,
    session: AsyncSession,
    current_user: dict | None = None,
):
    obj = await get_controller(obj_id, session)
    if current_user:
        roles = get_roles(current_user)
        if not any(role in roles for role in ("RESPONSABLE", "ADMIN")):
            db_user = await utilisateur_service.get_by_keycloak_id(session, current_user["sub"])
            if db_user is None or obj.technicien_id != db_user.id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Vous ne pouvez supprimer que vos propres réclamations"
                )
    try:
        await reclamation_service.delete(session, obj)
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Impossible de supprimer cette réclamation : elle est liée à une réparation."
        )
    return {"message": "Réclamation supprimée avec succès"}
