from logging.config import fileConfig
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import pool
from alembic import context
from sqlmodel import SQLModel

from app.db.base import Base  # Import Base from your project
from app.core.config import settings  # Import settings for DATABASE_URL
from app.models.user import User  # noqa: F401 — register model with Base metadata
from app.models.push_token import PushNotificationToken  # noqa: F401 — register model with Base metadata
from app.models.article import Article  # noqa: F401 — register model with Base metadata
from app.models.deck import Deck  # noqa: F401
from app.models.card import Card  # noqa: F401
from app.models.reading import Reading  # noqa: F401
from app.models.reading_card import ReadingCard  # noqa: F401
from app.models.reading_share import ReadingShare  # noqa: F401
from app.models.community import CommunityPost, CommunityReaction, CommunityComment, CommunityChallenge, ChallengeStat, SavedPost  # noqa: F401
from app.models.compatibility_share import CompatibilityShare  # noqa: F401
from app.models.feedback import Feedback  # noqa: F401
from app.models.gratitude import GratitudeEntry  # noqa: F401
from app.models.journal import JournalEntry  # noqa: F401
from app.models.numerology import NumerologyProfile, DailyNumerologyReading, NumerologyAction, CompatibilityReading  # noqa: F401
from app.models.daily_insight import DailyInsight  # noqa: F401
from app.models.user_streak import UserStreak  # noqa: F401
from app.models.user_badge import UserBadge  # noqa: F401
from app.models.user_settings import UserSettings  # noqa: F401
from app.models.intelligence_cache import IntelligenceCache  # noqa: F401

# this is the Alembic Config object, which provides access to the .ini file.
config = context.config


# Set the database URL dynamically from the .env file
config.set_main_option("sqlalchemy.url", settings.DATABASE_URL)
# Interpret the config file for Python logging.
fileConfig(config.config_file_name)


def run_migrations_offline():
    """Run migrations in 'offline' mode."""
    context.configure(
        url=config.get_main_option("sqlalchemy.url"),
        target_metadata=Base.metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        transaction_per_migration=True,  # Add this line
    )

    with context.begin_transaction():
        context.run_migrations()


async def run_migrations_online():
    """Run migrations in 'online' mode."""
    connectable = create_async_engine(
        config.get_main_option("sqlalchemy.url"),
        poolclass=pool.NullPool,
        echo=True,  # Enable SQL echo for debugging
    )

    async with connectable.connect() as connection:
        await connection.run_sync(
            lambda conn: context.configure(
                connection=conn,
                target_metadata=Base.metadata,
                transaction_per_migration=True,  # Add this line
            )
        )

        # Correctly invoke context.run_migrations without passing arguments
        await connection.run_sync(lambda _: context.run_migrations())


if context.is_offline_mode():
    run_migrations_offline()
else:
    import asyncio

    asyncio.run(run_migrations_online())
