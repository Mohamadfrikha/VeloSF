from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.services import utilisateur_service
from src.schemas.utilisateur_schema import (
    UtilisateurCreate,
    UtilisateurUpdate,
    TechnicienCreate,
    TechnicienUpdate,
    InscriptionCreate,
    InscriptionResponse,
    UtilisateurRead,
    ChangePasswordRequest,
)
from src.schemas.carte_abonnement_schema import CarteAbonnementRead


async def create_controller(data: UtilisateurCreate, session: AsyncSession):
    return await utilisateur_service.create(session, data)


async def inscrire_controller(data: InscriptionCreate, session: AsyncSession):
    user, carte = await utilisateur_service.inscrire_utilisateur(session, data)
    carte_read = CarteAbonnementRead.model_validate(carte) if carte else None
    return InscriptionResponse(
        utilisateur=UtilisateurRead.model_validate(user),
        carte=carte_read,
        message=f"Compte créé avec succès avec option {data.type_choisi}."
    )


async def get_me_controller(current_user: dict, session: AsyncSession):
    keycloak_id = current_user.get("sub")
    if not keycloak_id:
        raise HTTPException(status_code=401, detail="Identifiant utilisateur introuvable")

    user = await utilisateur_service.get_by_keycloak_id(session, keycloak_id)
    if user is None:
        raise HTTPException(status_code=404, detail="Profil utilisateur introuvable")
    return user


async def update_me_controller(
    current_user: dict,
    data: UtilisateurUpdate,
    session: AsyncSession
):
    user = await get_me_controller(current_user, session)
    return await utilisateur_service.update(session, user, data)


async def change_my_password_controller(
    current_user: dict,
    data: ChangePasswordRequest,
    session: AsyncSession,
):
    user = await get_me_controller(current_user, session)
    return await utilisateur_service.change_password(session, user, data)


async def get_all_controller(session: AsyncSession):
    return await utilisateur_service.get_all(session)


async def get_controller(obj_id: UUID, session: AsyncSession):
    obj = await utilisateur_service.get_by_id(session, obj_id)
    if obj is None:
        raise HTTPException(status_code=404, detail="Utilisateur introuvable")
    return obj


async def update_controller(obj_id: UUID, data: UtilisateurUpdate, session: AsyncSession):
    obj = await get_controller(obj_id, session)
    return await utilisateur_service.update(session, obj, data)


async def delete_controller(obj_id: UUID, session: AsyncSession):
    obj = await get_controller(obj_id, session)

    await utilisateur_service.delete(session, obj)

    return {"message": "Utilisateur supprimé avec succès"}


# Ajouter un technicien
async def create_technicien_controller(
    data: TechnicienCreate,
    session: AsyncSession
):
    return await utilisateur_service.create_technicien(
        session, data
    )


# Récupérer tous les techniciens
async def get_all_techniciens_controller(
    session: AsyncSession
):
    return await utilisateur_service.get_all_techniciens(session)


# Récupérer un technicien par ID
async def get_technicien_controller(
    obj_id: UUID,
    session: AsyncSession
):
    obj = await utilisateur_service.get_technicien_by_id(
        session, obj_id
    )

    if obj is None:
        raise HTTPException(
            status_code=404,
            detail="Technicien introuvable"
        )

    return obj


# Modifier un technicien
async def update_technicien_controller(
    obj_id: UUID,
    data: TechnicienUpdate,
    session: AsyncSession
):
    obj = await get_technicien_controller(obj_id, session)

    return await utilisateur_service.update_technicien(
        session, obj, data
    )


# Supprimer un technicien
async def delete_technicien_controller(
    obj_id: UUID,
    session: AsyncSession
):
    obj = await get_technicien_controller(obj_id, session)

    await utilisateur_service.delete_technicien(
        session, obj
    )

    return {"message": "Technicien supprimé avec succès"}
