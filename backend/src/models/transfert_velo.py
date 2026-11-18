import uuid
from datetime import datetime, timezone

from sqlmodel import SQLModel, Field, text


class TransfertVelo(SQLModel, table=True):
    __tablename__ = "transferts_velo"

    id: uuid.UUID = Field(
        default_factory=uuid.uuid4,
        primary_key=True,
        sa_column_kwargs={
            "server_default": text("gen_random_uuid()")
        }
    )
    date_transfert: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    velo_id: uuid.UUID = Field(
        foreign_key="velos.id"
    )

    station_depart_id: uuid.UUID = Field(
        foreign_key="stations.id"
    )

    station_arrivee_id: uuid.UUID = Field(
        foreign_key="stations.id"
    )

    mission_id: uuid.UUID = Field(
        foreign_key="missions.id"
    )