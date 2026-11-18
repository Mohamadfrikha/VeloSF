
import uuid
from datetime import datetime, timezone

from sqlmodel import SQLModel, Field, text


class Station(SQLModel, table=True):
    __tablename__ = "stations"

    id: uuid.UUID = Field(
        default_factory=uuid.uuid4,
        primary_key=True,
        sa_column_kwargs={
            "server_default": text("gen_random_uuid()")
        }
    )

    nom: str = Field(
        min_length=2,
        max_length=100
    )

    adresse: str = Field(
        min_length=5,
        max_length=255
    )

    latitude: float = Field(ge=-90, le=90)

    longitude: float = Field(ge=-180, le=180)

    capacite: int = Field(gt=0)

    est_active: bool = Field(default=True)

    date_creation: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    date_modification: datetime | None = Field(default=None)
