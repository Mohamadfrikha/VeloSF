import pytest
from src.services import type_velo_service
from src.schemas.type_velo_schema import TypeVeloCreate, TypeVeloUpdate


@pytest.mark.asyncio
async def test_type_velo_crud(session):
    data = TypeVeloCreate(nom="Vélo Electrique", description="Vélo à assistance électrique")
    tv = await type_velo_service.create(session, data)
    assert tv.id is not None
    assert tv.nom == "Vélo Electrique"

    # Get all
    all_tv = await type_velo_service.get_all(session)
    assert len(all_tv) == 1

    # Get by id
    f = await type_velo_service.get_by_id(session, tv.id)
    assert f is not None
    assert f.description == "Vélo à assistance électrique"

    # Update
    up = TypeVeloUpdate(description="Moteur 250W")
    updated = await type_velo_service.update(session, f, up)
    assert updated.description == "Moteur 250W"

    # Delete
    await type_velo_service.delete(session, updated)
    assert await type_velo_service.get_by_id(session, tv.id) is None
