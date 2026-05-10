from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete, text
from sqlalchemy.dialects.postgresql import insert as pg_insert
from datetime import date, datetime
from typing import Optional
import unicodedata

from app.models.numerology import (
    NumerologyProfile,
    DailyNumerologyReading,
    NumerologyAction,
)


class NumerologyService:
    """Service for numerology calculations and data management."""

    def __init__(self, db: AsyncSession):
        self.db = db

    # ==================== Number Calculation Methods ====================

    @staticmethod
    def reduce_to_single_digit(num: int) -> int:
        """Reduce a number to single digit (1-9)."""
        while num > 9:
            num = sum(int(digit) for digit in str(num))
        return num

    @staticmethod
    def remove_accents(text: str) -> str:
        """Remove Vietnamese accents for letter value calculation."""
        nfd = unicodedata.normalize("NFD", text)
        return "".join(char for char in nfd if unicodedata.category(char) != "Mn")

    def calculate_life_path(self, birth_date: date) -> int:
        """Calculate Life Path number from birthdate."""
        day = birth_date.day
        month = birth_date.month
        year = birth_date.year

        total = day + month + year
        return self.reduce_to_single_digit(total)

    def calculate_destiny(self, full_name: str) -> int:
        """Calculate Destiny number from full name."""
        # Letter values (A=1, B=2, ..., I=9, J=1, ...)
        letter_values = {}
        for i, letter in enumerate("ABCDEFGHIJKLMNOPQRSTUVWXYZ"):
            letter_values[letter] = (i % 9) + 1

        # Remove accents and convert to uppercase
        clean_name = self.remove_accents(full_name).upper()

        # Sum letter values
        total = sum(letter_values.get(char, 0) for char in clean_name if char.isalpha())

        return self.reduce_to_single_digit(total)

    def calculate_soul(self, full_name: str) -> int:
        """Calculate Soul number from vowels in name."""
        vowels = (
            "AEIOUÀÁẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬÈÉẺẼẸÊẾỀỂỄỆÌÍỈĨỊÒÓỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÙÚỦŨỤƯỨỪỬỮỰỲÝỶỸỴ"
        )

        letter_values = {}
        for i, letter in enumerate("ABCDEFGHIJKLMNOPQRSTUVWXYZ"):
            letter_values[letter] = (i % 9) + 1

        clean_name = full_name.upper()
        total = sum(
            letter_values.get(self.remove_accents(char), 0)
            for char in clean_name
            if char in vowels
        )

        return self.reduce_to_single_digit(total)

    def calculate_personality(self, full_name: str) -> int:
        """Calculate Personality number from consonants in name."""
        vowels = (
            "AEIOUÀÁẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬÈÉẺẼẸÊẾỀỂỄỆÌÍỈĨỊÒÓỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÙÚỦŨỤƯỨỪỬỮỰỲÝỶỸỴ"
        )

        letter_values = {}
        for i, letter in enumerate("ABCDEFGHIJKLMNOPQRSTUVWXYZ"):
            letter_values[letter] = (i % 9) + 1

        clean_name = full_name.upper()
        total = sum(
            letter_values.get(self.remove_accents(char), 0)
            for char in clean_name
            if char.isalpha() and char not in vowels
        )

        return self.reduce_to_single_digit(total)

    def calculate_personal_day(self, birth_date: date, target_date: date) -> int:
        """Calculate Personal Day number."""
        personal_month = self.calculate_personal_month(birth_date, target_date)
        day = target_date.day

        total = personal_month + day
        return self.reduce_to_single_digit(total)

    def calculate_personal_month(self, birth_date: date, target_date: date) -> int:
        """Calculate Personal Month number."""
        personal_year = self.calculate_personal_year(birth_date, target_date)
        month = target_date.month

        total = personal_year + month
        return self.reduce_to_single_digit(total)

    def calculate_personal_year(self, birth_date: date, target_date: date) -> int:
        """Calculate Personal Year number."""
        birth_month = birth_date.month
        birth_day = birth_date.day
        current_year = target_date.year

        total = birth_month + birth_day + current_year
        return self.reduce_to_single_digit(total)

    # ==================== Database Methods ====================

    async def create_or_update_profile(
        self, user_id: int, full_name: str, birth_date: date
    ) -> NumerologyProfile:
        """Create or update numerology profile with calculated numbers."""

        # Calculate all numbers
        life_path = self.calculate_life_path(birth_date)
        destiny = self.calculate_destiny(full_name)
        soul = self.calculate_soul(full_name)
        personality = self.calculate_personality(full_name)

        # Check if profile exists
        stmt = select(NumerologyProfile).where(NumerologyProfile.user_id == user_id)
        result = await self.db.execute(stmt)
        profile = result.scalar_one_or_none()

        if profile:
            # Update existing
            profile.full_name = full_name
            profile.birth_date = birth_date
            profile.life_path_number = life_path
            profile.destiny_number = destiny
            profile.soul_number = soul
            profile.personality_number = personality
            profile.updated_at = datetime.utcnow()
        else:
            # Create new
            profile = NumerologyProfile(
                user_id=user_id,
                full_name=full_name,
                birth_date=birth_date,
                life_path_number=life_path,
                destiny_number=destiny,
                soul_number=soul,
                personality_number=personality,
            )
            self.db.add(profile)

        await self.db.commit()
        await self.db.refresh(profile)
        return profile

    async def get_profile(self, user_id: int) -> Optional[NumerologyProfile]:
        """Get user's numerology profile."""
        stmt = select(NumerologyProfile).where(NumerologyProfile.user_id == user_id)
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def create_reading(
        self,
        user_id: int,
        reading_date: date,
        personal_day_number: int,
        personal_month_number: int,
        personal_year_number: int,
        **insights
    ) -> DailyNumerologyReading:
        """Insert a daily reading, ignoring concurrent duplicate inserts.

        Uses INSERT … ON CONFLICT DO NOTHING so that if two requests race to
        create the same (user_id, reading_date) row, only one wins and neither
        crashes.  The winner is fetched and returned in both cases.
        """
        values = dict(
            user_id=user_id,
            reading_date=reading_date,
            personal_day_number=personal_day_number,
            personal_month_number=personal_month_number,
            personal_year_number=personal_year_number,
            **insights,
        )
        stmt = (
            pg_insert(DailyNumerologyReading)
            .values(**values)
            .on_conflict_do_nothing(
                constraint="uq_daily_numerology_readings_user_date"
            )
        )
        await self.db.execute(stmt)
        await self.db.commit()

        # Fetch whichever row (ours or the concurrent winner) now exists.
        return await self.get_reading(user_id, reading_date)  # type: ignore[return-value]

    async def get_reading(
        self, user_id: int, reading_date: date
    ) -> Optional[DailyNumerologyReading]:
        """Get reading for specific date.

        Uses .first() (not scalar_one_or_none) so that any pre-existing
        duplicate rows in production don't cause MultipleResultsFound errors
        while the migration is running or on older databases.
        """
        stmt = (
            select(DailyNumerologyReading)
            .where(
                DailyNumerologyReading.user_id == user_id,
                DailyNumerologyReading.reading_date == reading_date,
            )
            .order_by(DailyNumerologyReading.id.desc())
            .limit(1)
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def track_action(
        self, user_id: int, reading_id: int, action_type: str, action_context: str
    ) -> NumerologyAction:
        """Track user action from numerology suggestion."""

        action = NumerologyAction(
            user_id=user_id,
            reading_id=reading_id,
            action_type=action_type,
            action_context=action_context,
        )

        self.db.add(action)
        await self.db.commit()
        await self.db.refresh(action)
        return action

    async def delete_reading(self, user_id: int, reading_date: date) -> None:
        """Delete a specific reading for a user (used when profile is updated)."""
        from app.models.numerology import DailyNumerologyReading

        stmt = delete(DailyNumerologyReading).where(
            DailyNumerologyReading.user_id == user_id,
            DailyNumerologyReading.reading_date == reading_date,
        )
        await self.db.execute(stmt)
        await self.db.commit()
