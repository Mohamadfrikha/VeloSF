import uuid
from datetime import datetime, timezone

from sqlmodel import SQLModel, Field, text

class Reclamation(SQLModel, table=True):
    __tablename__ = "reclamations"

    id: uuid.UUID = Field(
        default_factory=uuid.uuid4,
        primary_key=True,
        sa_column_kwargs={
            "server_default": text("gen_random_uuid()")
        }
    )

    diagnostic: str = Field(min_length=5, max_length=500)

    date_reclamation: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    velo_id: uuid.UUID = Field(
        foreign_key="velos.id"
    )

    technicien_id: uuid.UUID = Field(
        foreign_key="utilisateurs.id"
    )