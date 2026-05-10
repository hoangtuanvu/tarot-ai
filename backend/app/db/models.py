import asyncio
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import settings

DATABASE_URL = settings.DATABASE_URL

# Only echo SQL when explicitly enabled. Echoing every statement to stdout in
# production has measurable overhead (5-10% under load) and floods log
# aggregation systems. Set ENVIRONMENT=local in .env to keep local debugging.
engine = create_async_engine(
    DATABASE_URL,
    future=True,
    echo=(settings.ENVIRONMENT == "local"),
    pool_pre_ping=True,  # Verify connections before using
    pool_size=20,  # Connection pool size
    max_overflow=10,  # Max overflow connections
    pool_recycle=3600,  # Recycle connections every hour
)
async_session = sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


async def connect_to_database():
    retries = 5
    for attempt in range(retries):
        try:
            async with engine.begin() as conn:
                await conn.run_sync(lambda conn: None)  # Test connection
            print("Database connection successful")
            break
        except Exception as e:
            print(f"Database connection failed: {e}")
            if attempt < retries - 1:
                await asyncio.sleep(2**attempt)  # Exponential backoff
            else:
                raise e


async def get_db():
    async with async_session() as session:
        yield session
