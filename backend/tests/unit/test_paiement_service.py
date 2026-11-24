from decimal import Decimal
from datetime import datetime, timezone
import pytest
from src.services import (
    paiement_service,
    location_service,
    station_service,
    velo_service,
    type_velo_service,
    carte_abonnement_service
)
from src.schemas.paiement_schema import PaiementCreate, PaiementUpdate
from src.schemas.location_schema import LocationCreate
from src.schemas.station_schema import StationCreate
from src.schemas.velo_schema import VeloCreate
from src.schemas.type_velo_schema import TypeVeloCreate
from src.schemas.carte_abonnement_schema import DemandeCarteTemporaire
from src.models.velo import StatutVelo
from src.models.paiement import TypePaiement, StatutPaiement


@pytest.mark.asyncio
async def test_paiement_crud(session):
    # Setup location
    st = await station_service.create_station(
        session, StationCreate(nom="St Paie", adresse="Adr", latitude=34.0, longitude=10.0, capacite=10)
    )
    tv = await type_velo_service.create(session, TypeVeloCreate(nom="Type Paie"))
    velo = await velo_service.ajouter_velo(
        session,
        VeloCreate(numero_serie="VELO-PAIE-001", couleur="Noir", statut=StatutVelo.DISPONIBLE, date_acquisition=datetime.now(timezone.utc), type_velo_id=tv.id, station_id=st.id)
    )
    carte = await carte_abonnement_service.demander_carte_temporaire(
        session, DemandeCarteTemporaire(nom_complet="Paiement User", email="paie@test.tn")
    )
    loc = await location_service.create(
        session, LocationCreate(velo_id=velo.id, carte_id=carte.id, station_depart_id=st.id)
    )

    # 1. Create payment
    data = PaiementCreate(
        montant=Decimal("5.000"),
        type_paiement=TypePaiement.FRAIS_LOCATION,
        statut=StatutPaiement.PAYE,
        location_id=loc.id
    )
    paiement = await paiement_service.create(session, data)
    assert paiement.id is not None
    assert paiement.montant == Decimal("5.000")

    # 2. Get by location
    by_loc = await paiement_service.get_by_location(session, loc.id)
    assert len(by_loc) == 1

    # 3. Rembourser caution
    caution_remb = await paiement_service.rembourser_caution(session, loc.id, Decimal("20.000"))
    assert caution_remb.statut == StatutPaiement.REMBOURSE
    assert caution_remb.type_paiement == TypePaiement.CAUTION
