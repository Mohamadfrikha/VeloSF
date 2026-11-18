
import uuid

from sqlmodel import SQLModel, Field, text


class TypeVelo(SQLModel, table=True):
    __tablename__ = "types_velo"

    id: uuid.UUID = Field(
        default_factory=uuid.uuid4,
        primary_key=True,
        sa_column_kwargs={
            "server_default": text("gen_random_uuid()")
        }
    )

    nom: str = Field(
        unique=True,
        min_length=2,
        max_length=100
    )

    description: str | None = Field(
        default=None,
        max_length=255
    )
