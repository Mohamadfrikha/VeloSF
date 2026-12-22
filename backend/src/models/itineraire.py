import uuid
from datetime import datetime, timezone

from sqlmodel import SQLModel, Field, text


class Itineraire(SQLModel, table=True):
    __tablename__ = "itineraires"

    id: uuid.UUID = Field(
        default_factory=uuid.uuid4,
        primary_key=True,
        sa_column_kwargs={
            "server_default": text("gen_random_uuid()")
        }
    )

    nom: str = Field(min_length=2, max_length=100)
    description: str | None = Field(default=None, max_length=500)

    date_prevue: datetime

    responsable_id: uuid.UUID = Field(
        foreign_key="utilisateurs.id"
    )

    camion_id: uuid.UUID | None = Field(
        default=None,
        foreign_key="camions.id"
    )

    date_creation: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )