from datetime import date
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from loguru import logger

from app.models.user_streak import UserStreak
from app.models.user_badge import UserBadge, BadgeType


async def get_or_create_streak(user_id: int, db: AsyncSession) -> UserStreak:
    """Fetch existing streak row or create a new one with defaults."""
    result = await db.execute(select(UserStreak).where(UserStreak.user_id == user_id))
    streak = result.scalar_one_or_none()
    if streak is None:
        streak = UserStreak(user_id=user_id, current_streak=0, longest_streak=0)
        db.add(streak)
        await db.commit()
        await db.refresh(streak)
    return streak


async def update_user_streak(user_id: int, db: AsyncSession) -> UserStreak:
    """
    Record activity for today. Rules:
    - If last_activity_date == today: idempotent, no change
    - If last_activity_date == yesterday: increment current_streak
    - Otherwise (gap or None): reset current_streak to 1
    Always update longest_streak if current_streak exceeds it.
    """
    streak = await get_or_create_streak(user_id, db)
    today = date.today()

    if streak.last_activity_date == today:
        return streak  # idempotent

    if streak.last_activity_date is not None:
        days_since = (today - streak.last_activity_date).days
        if days_since == 1:
            streak.current_streak += 1
        else:
            streak.current_streak = 1  # reset on gap
    else:
        streak.current_streak = 1  # first ever activity

    streak.last_activity_date = today
    if streak.current_streak > streak.longest_streak:
        streak.longest_streak = streak.current_streak

    await db.commit()
    await db.refresh(streak)
    return streak


async def check_and_award_badges(user_id: int, db: AsyncSession) -> list[UserBadge]:
    """Check milestone thresholds and award new badges. Never award duplicates."""
    streak = await get_or_create_streak(user_id, db)

    result = await db.execute(select(UserBadge).where(UserBadge.user_id == user_id))
    existing = {b.badge_type for b in result.scalars().all()}

    newly_awarded = []
    milestones = [
        (7, BadgeType.streak_7),
        (30, BadgeType.streak_30),
        (100, BadgeType.streak_100),
    ]

    for threshold, badge_type in milestones:
        if streak.current_streak >= threshold and badge_type.value not in existing:
            badge = UserBadge(user_id=user_id, badge_type=badge_type.value)
            db.add(badge)
            newly_awarded.append(badge)
            logger.info(f"Awarded badge {badge_type.value} to user {user_id}")

    if newly_awarded:
        await db.commit()
        for badge in newly_awarded:
            await db.refresh(badge)

    return newly_awarded


async def get_user_streak(user_id: int, db: AsyncSession) -> tuple[UserStreak, list[UserBadge]]:
    """Return current streak + all earned badges."""
    streak = await get_or_create_streak(user_id, db)
    result = await db.execute(select(UserBadge).where(UserBadge.user_id == user_id))
    badges = result.scalars().all()
    return streak, list(badges)
