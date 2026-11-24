import pytest
from src.services import station_service
from src.schemas.station_schema import StationCreate, StationUpdate


@pytest.mark.asyncio
async def test_station_crud(session):
    # 1. Create
    data = StationCreate(
        nom="Station Habib Bourguiba",
        adresse="Avenue Habib Bourguiba, Sfax",
        latitude=34.7406,
        longitude=10.7603,
        capacite=20,
        est_active=True
    )
    station = await station_service.create_station(session, data)
    assert station.id is not None
    assert station.nom == "Station Habib Bourguiba"
    assert station.capacite == 20

    # 2. Get all
    stations = await station_service.get_all_stations(session)
    assert len(stations) == 1
    assert stations[0].id == station.id

    # 3. Get by id
    fetched = await station_service.get_station_by_id(session, station.id)
    assert fetched is not None
    assert fetched.nom == station.nom

    # 4. Update
    update_data = StationUpdate(capacite=25, nom="Station Habib Bourguiba Renommee")
    updated = await station_service.update_station(session, station, update_data)
    assert updated.capacite == 25
    assert updated.nom == "Station Habib Bourguiba Renommee"

    # 5. Delete
    await station_service.delete_station(session, updated)
    deleted = await station_service.get_station_by_id(session, station.id)
    assert deleted is None
