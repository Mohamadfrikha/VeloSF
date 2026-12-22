import pytest
from fastapi import HTTPException
from src.services import fournisseur_service
from src.schemas.fournisseur_schema import FournisseurCreate, FournisseurUpdate


@pytest.mark.asyncio
async def test_fournisseur_crud(session):
    data = FournisseurCreate(
        nom="Bike Tunisia",
        email="contact@biketunisia.tn",
        telephone="74111222",
        adresse="Sfax, Tunisie"
    )
    fournisseur = await fournisseur_service.ajouter_fournisseur(session, data)
    assert fournisseur.id is not None
    assert fournisseur.nom == "Bike Tunisia"

    # Get all
    all_f = await fournisseur_service.get_fournisseurs(session)
    assert len(all_f) == 1

    # Get by id
    f = await fournisseur_service.get_fournisseur_par_id(session, fournisseur.id)
    assert f is not None
    assert f.email == "contact@biketunisia.tn"

    # Update
    up_data = FournisseurUpdate(nom="Bike Tunisia Updated", adresse="Nouvelle Adresse Sfax")
    updated = await fournisseur_service.modifier_fournisseur(session, f, up_data)
    assert updated.nom == "Bike Tunisia Updated"
    assert updated.adresse == "Nouvelle Adresse Sfax"

    # Delete
    await fournisseur_service.supprimer_fournisseur(session, updated)
    assert await fournisseur_service.get_fournisseur_par_id(session, fournisseur.id) is None


@pytest.mark.asyncio
async def test_fournisseur_unique_email_and_telephone(session):
    f1 = await fournisseur_service.ajouter_fournisseur(
        session,
        FournisseurCreate(
            nom="Fournisseur Un",
            email="un@exemple.tn",
            telephone="74111000",
            adresse="Sfax, Tunisie",
        ),
    )
    f2 = await fournisseur_service.ajouter_fournisseur(
        session,
        FournisseurCreate(
            nom="Fournisseur Deux",
            email="deux@exemple.tn",
            telephone="74222000",
            adresse="Tunis, Tunisie",
        ),
    )

    # Doublon email (insensible à la casse)
    with pytest.raises(HTTPException) as exc_email:
        await fournisseur_service.ajouter_fournisseur(
            session,
            FournisseurCreate(
                nom="Autre",
                email="UN@EXEMPLE.TN",
                telephone="74333000",
                adresse="Sousse, Tunisie",
            ),
        )
    assert exc_email.value.status_code == 409

    # Doublon téléphone à la création
    with pytest.raises(HTTPException) as exc_tel:
        await fournisseur_service.ajouter_fournisseur(
            session,
            FournisseurCreate(
                nom="Autre",
                email="trois@exemple.tn",
                telephone="74111000",
                adresse="Sousse, Tunisie",
            ),
        )
    assert exc_tel.value.status_code == 409

    # Doublon téléphone à la modification
    with pytest.raises(HTTPException) as exc_up_tel:
        await fournisseur_service.modifier_fournisseur(
            session,
            f2,
            FournisseurUpdate(telephone="74111000"),
        )
    assert exc_up_tel.value.status_code == 409

    # Mise à jour avec ses propres coordonnées autorisée
    updated = await fournisseur_service.modifier_fournisseur(
        session,
        f1,
        FournisseurUpdate(email="un@exemple.tn", telephone="74111000", nom="Fournisseur Un Maj"),
    )
    assert updated.nom == "Fournisseur Un Maj"
