
import os

from dotenv import load_dotenv

# Charger backend/.env (sans écraser les variables déjà définies)
load_dotenv()

from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlmodel import SQLModel

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://postgres:postgres@127.0.0.1:5433/velosf"
)

# Engine asynchrone
engine = create_async_engine(
    DATABASE_URL,
    echo=True
)

# Session maker
async_session = async_sessionmaker(
    bind=engine,
    expire_on_commit=False,
    class_=AsyncSession
)


# Dépendance FastAPI
async def get_session():
    async with async_session() as session:
        yield session
