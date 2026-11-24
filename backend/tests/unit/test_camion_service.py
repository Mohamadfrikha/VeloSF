import pytest
from src.services import camion_service
from src.schemas.camion_schema import CamionCreate, CamionUpdate


@pytest.mark.asyncio
async def test_camion_crud(session):
    data = CamionCreate(
        immatriculation="123 TUN 789",
        capacite=12,
        est_disponible=True,
        description="Camion de transfert"
    )
    camion = await camion_service.create(session, data)
    assert camion.id is not None
    assert camion.immatriculation == "123 TUN 789"

    # Get by immatriculation
    f = await camion_service.get_by_immatriculation(session, "123 TUN 789")
    assert f is not None

    # Update
    up = CamionUpdate(capacite=15, est_disponible=False)
    updated = await camion_service.update(session, camion, up)
    assert updated.capacite == 15
    assert updated.est_disponible is False

    # Delete
    await camion_service.delete(session, updated)
    assert await camion_service.get_by_id(session, camion.id) is None
