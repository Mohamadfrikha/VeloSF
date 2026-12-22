import secrets
from datetime import datetime, timezone, timedelta
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError
from fastapi import HTTPException

from src.integrations import email_service
from src.integrations.keycloak import keycloak_service
from src.models.utilisateur import Utilisateur
from src.models.carte_abonnement import CarteAbonnement, TypeCarte, StatutCarte
from src.schemas.utilisateur_schema import (
    UtilisateurCreate,
    UtilisateurUpdate,
    TechnicienCreate,
    TechnicienUpdate,
    InscriptionCreate,
    ChangePasswordRequest,
)
from src.services.carte_abonnement_service import generer_numero_carte


# Ajouter un utilisateur
async def create(session: AsyncSession, data: UtilisateurCreate):
    utilisateur = Utilisateur(**data.model_dump())

    session.add(utilisateur)
    await session.commit()
    await session.refresh(utilisateur)

    return utilisateur


# Inscription publique (US9 - choix entre abonnement et location occasionnelle)
async def inscrire_utilisateur(session: AsyncSession, data: InscriptionCreate):
    # Vérifier l'existence préalable par email
    stmt = select(Utilisateur).where(Utilisateur.email == data.email)
    res = await session.execute(stmt)
    if res.scalar_one_or_none():
        raise HTTPException(
            status_code=409,
            detail="Un utilisateur avec cet email existe déjà"
        )

    # Vérifier l'existence préalable par CIN
    if data.cin:
        stmt_cin = select(Utilisateur).where(Utilisateur.cin == data.cin)
        res_cin = await session.execute(stmt_cin)
        if res_cin.scalar_one_or_none():
            raise HTTPException(
                status_code=409,
                detail="Un utilisateur avec ce numéro de CIN existe déjà"
            )

    # Création du compte de connexion Keycloak lorsque l'utilisateur choisit
    # un mot de passe (inscription depuis l'application web).
    keycloak_created = False
    if data.password:
        role_name = "ABONNE" if data.type_choisi == "ABONNEMENT" else "UTILISATEUR_OCCASIONNEL"
        keycloak_id = await keycloak_service.create_user_with_role(
            email=data.email,
            nom_complet=data.nom_complet,
            password=data.password,
            role_name=role_name,
        )
        keycloak_created = True
    else:
        keycloak_id = f"user-{secrets.token_hex(8)}"

    async def rollback_keycloak():
        if keycloak_created:
            try:
                await keycloak_service.delete_user(keycloak_id)
            except Exception:  # le rollback ne doit pas masquer l'erreur d'origine
                pass

    utilisateur = Utilisateur(
        keycloak_id=keycloak_id,
        nom_complet=data.nom_complet,
        email=data.email,
        telephone=data.telephone,
        cin=data.cin,
        est_actif=True
    )
    session.add(utilisateur)
    try:
        await session.flush()
    except IntegrityError as e:
        await session.rollback()
        await rollback_keycloak()
        err_msg = str(e.orig).lower() if hasattr(e, 'orig') else str(e).lower()
        if "cin" in err_msg:
            raise HTTPException(status_code=409, detail="Un utilisateur avec ce numéro de CIN existe déjà")
        elif "email" in err_msg:
            raise HTTPException(status_code=409, detail="Un utilisateur avec cet email existe déjà")
        raise HTTPException(status_code=409, detail="Conflit d'intégrité : ces données existent déjà")

    carte = None
    now = datetime.now(timezone.utc)
    if data.type_choisi == "ABONNEMENT":
        carte = CarteAbonnement(
            numero_carte=generer_numero_carte(TypeCarte.ABONNEMENT),
            type_carte=TypeCarte.ABONNEMENT,
            statut=StatutCarte.ACTIVE,
            date_debut=now,
            date_fin=now + timedelta(days=365),
            utilisateur_id=utilisateur.id
        )
        session.add(carte)
    elif data.type_choisi == "OCCASIONNEL":
        carte = CarteAbonnement(
            numero_carte=generer_numero_carte(TypeCarte.TEMPORAIRE),
            type_carte=TypeCarte.TEMPORAIRE,
            statut=StatutCarte.ACTIVE,
            date_debut=now,
            date_fin=now + timedelta(days=1),
            utilisateur_id=utilisateur.id
        )
        session.add(carte)

    try:
        await session.commit()
    except Exception:
        await session.rollback()
        await rollback_keycloak()
        raise
    await session.refresh(utilisateur)
    if carte:
        await session.refresh(carte)

    return utilisateur, carte


# Récupérer tous les utilisateurs
async def get_all(session: AsyncSession):
    statement = select(Utilisateur)
    result = await session.execute(statement)

    return result.scalars().all()


# Récupérer un utilisateur par ID
async def get_by_id(session: AsyncSession, obj_id: UUID):
    statement = select(Utilisateur).where(Utilisateur.id == obj_id)
    result = await session.execute(statement)

    return result.scalar_one_or_none()


# Récupérer un utilisateur par Keycloak ID
async def get_by_keycloak_id(session: AsyncSession, keycloak_id: str):
    statement = select(Utilisateur).where(Utilisateur.keycloak_id == keycloak_id)
    result = await session.execute(statement)

    return result.scalar_one_or_none()


# Récupérer un utilisateur par Email
async def get_by_email(session: AsyncSession, email: str):
    statement = select(Utilisateur).where(Utilisateur.email == email)
    result = await session.execute(statement)

    return result.scalar_one_or_none()


# Modifier un utilisateur
async def update(
    session: AsyncSession,
    utilisateur: Utilisateur,
    data: UtilisateurUpdate
):
    update_data = data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(utilisateur, key, value)

    await session.commit()
    await session.refresh(utilisateur)

    return utilisateur


# Supprimer un utilisateur
async def delete(session: AsyncSession, utilisateur: Utilisateur):
    await session.delete(utilisateur)
    await session.commit()


# Créer un technicien
async def create_technicien(
    session: AsyncSession,
    data: TechnicienCreate
):
    # Vérifier si l'email existe déjà dans PostgreSQL
    statement = select(Utilisateur).where(
        Utilisateur.email == data.email
    )
    result = await session.execute(statement)

    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=409,
            detail="Cet email existe déjà"
        )

    # Vérifier si le CIN existe déjà dans PostgreSQL
    if data.cin:
        cin_result = await session.execute(
            select(Utilisateur).where(Utilisateur.cin == data.cin)
        )
        if cin_result.scalar_one_or_none():
            raise HTTPException(
                status_code=409,
                detail="Un utilisateur avec ce numéro de CIN existe déjà"
            )

    # Générer automatiquement le mot de passe provisoire si non fourni
    temp_password = data.password or email_service.generate_temporary_password()
    kc_payload = data.model_copy(update={"password": temp_password})

    # Créer le compte et attribuer TECHNICIEN dans Keycloak
    keycloak_id = await keycloak_service.create_technicien(kc_payload)

    # Enregistrer les informations dans PostgreSQL avec changement de mot de passe requis
    utilisateur = Utilisateur(
        keycloak_id=keycloak_id,
        nom_complet=data.nom_complet,
        email=data.email,
        telephone=data.telephone,
        cin=data.cin,
        est_actif=True,
        doit_changer_mot_de_passe=True,
    )

    try:
        session.add(utilisateur)
        await session.flush()
    except IntegrityError as e:
        await session.rollback()
        await keycloak_service.delete_technicien(keycloak_id)
        err_msg = str(e.orig).lower() if hasattr(e, "orig") else str(e).lower()
        if "cin" in err_msg:
            raise HTTPException(status_code=409, detail="Un utilisateur avec ce numéro de CIN existe déjà")
        if "email" in err_msg:
            raise HTTPException(status_code=409, detail="Cet email existe déjà")
        raise HTTPException(status_code=409, detail="Conflit d'intégrité : ces données existent déjà")
    except Exception:
        await session.rollback()
        await keycloak_service.delete_technicien(keycloak_id)
        raise

    try:
        await email_service.send_technicien_credentials_email(
            to_email=data.email,
            nom_complet=data.nom_complet,
            temp_password=temp_password,
        )
    except Exception:
        await session.rollback()
        try:
            await keycloak_service.delete_technicien(keycloak_id)
        except Exception:
            pass
        raise

    await session.commit()
    await session.refresh(utilisateur)
    return utilisateur


# Récupérer tous les techniciens
async def get_all_techniciens(session: AsyncSession):
    techniciens = await keycloak_service.get_techniciens()

    keycloak_ids = [user["id"] for user in techniciens]

    if not keycloak_ids:
        return []

    statement = select(Utilisateur).where(
        Utilisateur.keycloak_id.in_(keycloak_ids)
    )

    result = await session.execute(statement)

    return result.scalars().all()


# Récupérer un technicien par ID
async def get_technicien_by_id(
    session: AsyncSession,
    obj_id: UUID
):
    statement = select(Utilisateur).where(
        Utilisateur.id == obj_id
    )

    result = await session.execute(statement)

    utilisateur = result.scalar_one_or_none()

    if utilisateur is None:
        return None

    # Vérifier que le compte possède réellement le rôle TECHNICIEN
    techniciens = await keycloak_service.get_techniciens()

    if not any(
        user["id"] == utilisateur.keycloak_id
        for user in techniciens
    ):
        return None

    return utilisateur


# Modifier un technicien
async def update_technicien(
    session: AsyncSession,
    utilisateur: Utilisateur,
    data: TechnicienUpdate
):
    update_data = data.model_dump(exclude_unset=True)

    if "email" in update_data:
        statement = select(Utilisateur).where(
            Utilisateur.email == update_data["email"],
            Utilisateur.id != utilisateur.id
        )
        result = await session.execute(statement)

        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=409,
                detail="Cet email existe déjà"
            )

    if "cin" in update_data and update_data["cin"]:
        cin_res = await session.execute(
            select(Utilisateur).where(
                Utilisateur.cin == update_data["cin"],
                Utilisateur.id != utilisateur.id,
            )
        )
        if cin_res.scalar_one_or_none():
            raise HTTPException(
                status_code=409,
                detail="Un utilisateur avec ce numéro de CIN existe déjà"
            )

    # Modifier Keycloak
    await keycloak_service.update_technicien(
        utilisateur.keycloak_id,
        data
    )

    # Modifier PostgreSQL
    for key, value in update_data.items():
        setattr(utilisateur, key, value)
    utilisateur.date_modification = datetime.now(timezone.utc)

    await session.commit()
    await session.refresh(utilisateur)

    return utilisateur


# Supprimer un technicien
async def delete_technicien(
    session: AsyncSession,
    utilisateur: Utilisateur
):
    await session.delete(utilisateur)
    try:
        await session.flush()
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=409,
            detail="Impossible de supprimer ce technicien car il est lié à des réclamations, réparations ou missions. Désactivez-le plutôt.",
        )

    # Supprimer le compte Keycloak uniquement après validation de la suppression DB
    await keycloak_service.delete_technicien(
        utilisateur.keycloak_id
    )
    await session.commit()


# Changer son mot de passe (notamment lors de la première connexion d'un technicien)
async def change_password(
    session: AsyncSession,
    utilisateur: Utilisateur,
    data: ChangePasswordRequest,
):
    if data.nouveau_mot_de_passe == data.ancien_mot_de_passe:
        raise HTTPException(
            status_code=400,
            detail="Le nouveau mot de passe doit être différent du mot de passe provisoire.",
        )

    valid = await keycloak_service.verify_password(
        utilisateur.email,
        data.ancien_mot_de_passe,
    )
    if not valid:
        raise HTTPException(
            status_code=400,
            detail="Mot de passe actuel incorrect.",
        )

    await keycloak_service.reset_user_password(
        utilisateur.keycloak_id,
        data.nouveau_mot_de_passe,
        temporary=False,
    )

    utilisateur.doit_changer_mot_de_passe = False
    utilisateur.date_modification = datetime.now(timezone.utc)
    await session.commit()
    await session.refresh(utilisateur)
    return utilisateur
