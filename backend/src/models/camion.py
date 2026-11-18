import uuid
from datetime import datetime, timezone

from sqlmodel import SQLModel, Field, text


class Camion(SQLModel, table=True):
    __tablename__ = "camions"

    id: uuid.UUID = Field(
        default_factory=uuid.uuid4,
        primary_key=True,
        sa_column_kwargs={
            "server_default": text("gen_random_uuid()")
        }
    )

    immatriculation: str = Field(
        unique=True,
        index=True,
        min_length=3,
        max_length=20
    )

    capacite: int = Field(gt=0)

    est_disponible: bool = Field(default=True)

    description: str | None = Field(
        default=None,
        max_length=255
    )

    date_creation: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )