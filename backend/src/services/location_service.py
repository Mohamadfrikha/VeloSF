from uuid import UUID
from datetime import datetime, timezone
from decimal import Decimal
from sqlalchemy import select, or_, and_, func
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.location import Location, StatutLocation
from src.models.velo import Velo, StatutVelo
from src.models.station import Station
from src.models.carte_abonnement import CarteAbonnement, TypeCarte, StatutCarte
from src.models.paiement import Paiement, TypePaiement, StatutPaiement
from src.schemas.location_schema import LocationCreate, LocationUpdate


# Créer une location (retrait du vélo)
async def create(session: AsyncSession, data: LocationCreate):
    location = Location(
        **data.model_dump(exclude_none=True)
    )
    if location.date_depart is None:
        location.date_depart = datetime.now(timezone.utc)
    location.statut = StatutLocation.EN_COURS

    session.add(location)

    # Mettre à jour le statut du vélo en LOUE et retirer de la station
    velo_statement = select(Velo).where(Velo.id == data.velo_id)
    velo_result = await session.execute(velo_statement)
    velo = velo_result.scalar_one_or_none()
    if velo:
        velo.statut = StatutVelo.LOUE
        velo.station_id = None

    await session.commit()
    await session.refresh(location)

    return location


# Récupérer toutes les locations
async def get_all(session: AsyncSession):
    statement = select(Location)
    result = await session.execute(statement)
    return result.scalars().all()


# Locations rattachées aux cartes d'un utilisateur (les plus récentes d'abord)
async def get_by_utilisateur(session: AsyncSession, utilisateur_id: UUID):
    statement = (
        select(Location)
        .join(CarteAbonnement, CarteAbonnement.id == Location.carte_id)
        .where(CarteAbonnement.utilisateur_id == utilisateur_id)
        .order_by(Location.date_depart.desc())
    )
    result = await session.execute(statement)
    return result.scalars().all()


# Récupérer une location par ID
async def get_by_id(session: AsyncSession, obj_id: UUID):
    statement = select(Location).where(Location.id == obj_id)
    result = await session.execute(statement)
    return result.scalar_one_or_none()


# Modifier une location
async def update(
    session: AsyncSession,
    location: Location,
    data: LocationUpdate
):
    update_data = data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(location, key, value)

    await session.commit()
    await session.refresh(location)

    return location


# Retourner un vélo à une station
async def retourner_velo(
    session: AsyncSession,
    location: Location,
    station_arrivee_id: UUID
):
    now = datetime.now(timezone.utc)
    location.date_retour = now
    location.station_arrivee_id = station_arrivee_id
    location.statut = StatutLocation.TERMINEE

    # Mettre à jour le vélo
    velo_statement = select(Velo).where(Velo.id == location.velo_id)
    velo_result = await session.execute(velo_statement)
    velo = velo_result.scalar_one_or_none()
    if velo:
        velo.statut = StatutVelo.DISPONIBLE
        velo.station_id = station_arrivee_id

    # Vérifier si carte temporaire et rembourser garantie
    garantie_remboursee = None
    carte_statement = select(CarteAbonnement).where(CarteAbonnement.id == location.carte_id)
    carte_result = await session.execute(carte_statement)
    carte = carte_result.scalar_one_or_none()

    if carte and carte.type_carte == TypeCarte.TEMPORAIRE:
        carte.statut = StatutCarte.RESTITUEE
        # Remboursement de la caution (20.000 DT par défaut)
        montant_caution = Decimal("20.000")
        paiement_remboursement = Paiement(
            montant=montant_caution,
            type_paiement=TypePaiement.CAUTION,
            statut=StatutPaiement.REMBOURSE,
            date_paiement=now,
            location_id=location.id
        )
        session.add(paiement_remboursement)
        garantie_remboursee = montant_caution

    await session.commit()
    await session.refresh(location)

    return location, garantie_remboursee


# Consulter les mouvements par station et par date (US15)
async def get_mouvements(
    session: AsyncSession,
    station_id: UUID | None = None,
    date_debut: datetime | None = None,
    date_fin: datetime | None = None
):
    conditions = []
    if station_id:
        conditions.append(
            or_(
                Location.station_depart_id == station_id,
                Location.station_arrivee_id == station_id
            )
        )
    if date_debut:
        conditions.append(Location.date_depart >= date_debut)
    if date_fin:
        conditions.append(Location.date_depart <= date_fin)

    query = select(Location)
    if conditions:
        query = query.where(and_(*conditions))

    result = await session.execute(query)
    locations = result.scalars().all()

    departs = sum(1 for loc in locations if station_id is None or loc.station_depart_id == station_id)
    arrivees = sum(1 for loc in locations if station_id is None or loc.station_arrivee_id == station_id)

    return locations, departs, arrivees


# Supprimer une location
async def delete(session: AsyncSession, location: Location):
    await session.delete(location)
    await session.commit()
