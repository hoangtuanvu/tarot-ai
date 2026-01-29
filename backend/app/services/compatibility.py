from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from datetime import date, datetime, timedelta
from typing import Optional, List

from app.models.numerology import CompatibilityReading


class CompatibilityService:
    """Service for compatibility calculations and data management."""

    def __init__(self, db: AsyncSession):
        self.db = db

    # Compatibility matrix (9x9) - same as frontend
    COMPATIBILITY_MATRIX = {
        1: {1: 85, 2: 70, 3: 88, 4: 65, 5: 92, 6: 75, 7: 68, 8: 78, 9: 72},
        2: {1: 70, 2: 90, 3: 75, 4: 82, 5: 68, 6: 95, 7: 80, 8: 72, 9: 88},
        3: {1: 88, 2: 75, 3: 82, 4: 65, 5: 95, 6: 78, 7: 70, 8: 72, 9: 85},
        4: {1: 65, 2: 82, 3: 65, 4: 88, 5: 60, 6: 85, 7: 78, 8: 90, 9: 70},
        5: {1: 92, 2: 68, 3: 95, 4: 60, 5: 75, 6: 70, 7: 85, 8: 72, 9: 78},
        6: {1: 75, 2: 95, 3: 78, 4: 85, 5: 70, 6: 90, 7: 72, 8: 75, 9: 92},
        7: {1: 68, 2: 80, 3: 70, 4: 78, 5: 85, 6: 72, 7: 88, 8: 70, 9: 82},
        8: {1: 78, 2: 72, 3: 72, 4: 90, 5: 72, 6: 75, 7: 70, 8: 85, 9: 68},
        9: {1: 72, 2: 88, 3: 85, 4: 70, 5: 78, 6: 92, 7: 82, 8: 68, 9: 80},
    }

    def calculate_score(self, your_number: int, their_number: int) -> int:
        """Calculate compatibility score based on life path numbers."""
        return self.COMPATIBILITY_MATRIX.get(your_number, {}).get(their_number, 70)

    def generate_cache_key(
        self,
        user_id: int,
        relationship_type: str,
        your_life_path: int,
        their_life_path: int,
    ) -> str:
        """Generate unique cache key for compatibility reading."""
        return f"{user_id}_{relationship_type}_{your_life_path}_{their_life_path}"

    async def get_cached_reading(
        self,
        user_id: int,
        relationship_type: str,
        your_life_path: int,
        their_life_path: int,
        cache_days: int = 30,
    ) -> Optional[CompatibilityReading]:
        """
        Get cached compatibility reading if exists and not outdated.

        Args:
            cache_days: Number of days to consider cache valid (default 30)
        """
        cache_key = self.generate_cache_key(
            user_id, relationship_type, your_life_path, their_life_path
        )

        stmt = select(CompatibilityReading).where(
            CompatibilityReading.cache_key == cache_key
        )
        result = await self.db.execute(stmt)
        reading = result.scalar_one_or_none()

        if reading:
            # Check if cache is still valid
            cache_expiry = reading.created_at + timedelta(days=cache_days)
            if datetime.utcnow() < cache_expiry:
                return reading
            else:
                # Cache expired, delete old record
                await self.db.delete(reading)
                await self.db.commit()

        return None

    async def create_reading(
        self,
        user_id: int,
        relationship_type: str,
        their_birth_date: date,
        their_life_path_number: int,
        your_life_path_number: int,
        compatibility_score: int,
        **ai_insights,
    ) -> CompatibilityReading:
        """Create new compatibility reading with AI insights."""

        cache_key = self.generate_cache_key(
            user_id, relationship_type, your_life_path_number, their_life_path_number
        )

        reading = CompatibilityReading(
            user_id=user_id,
            relationship_type=relationship_type,
            their_birth_date=their_birth_date,
            their_life_path_number=their_life_path_number,
            your_life_path_number=your_life_path_number,
            compatibility_score=compatibility_score,
            cache_key=cache_key,
            **ai_insights,
        )

        self.db.add(reading)
        await self.db.commit()
        await self.db.refresh(reading)
        return reading

    async def get_reading_by_id(
        self, user_id: int, reading_id: int
    ) -> Optional[CompatibilityReading]:
        """Get specific compatibility reading by ID."""
        stmt = select(CompatibilityReading).where(
            CompatibilityReading.id == reading_id,
            CompatibilityReading.user_id == user_id,
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def get_history(
        self, user_id: int, limit: int = 10, offset: int = 0
    ) -> tuple[List[CompatibilityReading], int]:
        """
        Get user's compatibility reading history.

        Returns:
            Tuple of (readings list, total count)
        """
        # Get total count
        count_stmt = select(CompatibilityReading).where(
            CompatibilityReading.user_id == user_id
        )
        count_result = await self.db.execute(count_stmt)
        total = len(count_result.all())

        # Get paginated results
        stmt = (
            select(CompatibilityReading)
            .where(CompatibilityReading.user_id == user_id)
            .order_by(desc(CompatibilityReading.created_at))
            .limit(limit)
            .offset(offset)
        )
        result = await self.db.execute(stmt)
        readings = result.scalars().all()

        return list(readings), total

    async def delete_reading(self, user_id: int, reading_id: int) -> bool:
        """Delete a specific compatibility reading."""
        stmt = select(CompatibilityReading).where(
            CompatibilityReading.id == reading_id,
            CompatibilityReading.user_id == user_id,
        )
        result = await self.db.execute(stmt)
        reading = result.scalar_one_or_none()

        if reading:
            await self.db.delete(reading)
            await self.db.commit()
            return True

        return False
