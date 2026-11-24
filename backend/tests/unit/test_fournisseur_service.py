import pytest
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
