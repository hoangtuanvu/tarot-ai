import pytest
from unittest.mock import AsyncMock, MagicMock
from datetime import date, timedelta
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user_streak import UserStreak
from app.models.user_badge import UserBadge, BadgeType
from app.services.streak_service import (
    update_user_streak,
    check_and_award_badges,
    get_user_streak,
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def make_streak(**kwargs):
    defaults = dict(user_id=1, current_streak=0, longest_streak=0, last_activity_date=None)
    defaults.update(kwargs)
    streak = MagicMock(spec=UserStreak)
    for k, v in defaults.items():
        setattr(streak, k, v)
    return streak


def make_execute_result(scalar=None, scalars_list=None):
    result = MagicMock()
    result.scalar_one_or_none.return_value = scalar
    scalars_mock = MagicMock()
    scalars_mock.all.return_value = scalars_list if scalars_list is not None else []
    result.scalars.return_value = scalars_mock
    return result


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

@pytest.fixture
def mock_db():
    """Mock AsyncSession — no real DB connection."""
    db = AsyncMock(spec=AsyncSession)
    db.execute = AsyncMock()
    db.add = MagicMock()
    db.commit = AsyncMock()
    db.refresh = AsyncMock()
    return db


# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------

async def test_first_activity_creates_streak_of_1(mock_db):
    """When no streak row exists, update creates one with current_streak=1."""
    mock_db.execute.return_value = make_execute_result(scalar=None)

    result = await update_user_streak(1, mock_db)

    assert result.current_streak == 1
    assert result.last_activity_date == date.today()


async def test_consecutive_day_increments_streak(mock_db):
    """When last_activity_date == yesterday, current_streak increments by 1."""
    yesterday = date.today() - timedelta(days=1)
    existing = make_streak(current_streak=3, longest_streak=3, last_activity_date=yesterday)
    mock_db.execute.return_value = make_execute_result(scalar=existing)

    result = await update_user_streak(1, mock_db)

    assert result.current_streak == 4
    assert result.last_activity_date == date.today()


async def test_gap_day_resets_streak_to_1(mock_db):
    """When last_activity_date == 2 days ago, current_streak resets to 1."""
    two_days_ago = date.today() - timedelta(days=2)
    existing = make_streak(current_streak=5, longest_streak=5, last_activity_date=two_days_ago)
    mock_db.execute.return_value = make_execute_result(scalar=existing)

    result = await update_user_streak(1, mock_db)

    assert result.current_streak == 1


async def test_same_day_ping_does_not_increment(mock_db):
    """When last_activity_date == today, current_streak stays the same (idempotent)."""
    today = date.today()
    existing = make_streak(current_streak=3, longest_streak=3, last_activity_date=today)
    mock_db.execute.return_value = make_execute_result(scalar=existing)

    result = await update_user_streak(1, mock_db)

    assert result.current_streak == 3
    mock_db.commit.assert_not_called()


async def test_streak_updates_longest_when_exceeded(mock_db):
    """When current_streak+1 > longest_streak, longest_streak is updated."""
    yesterday = date.today() - timedelta(days=1)
    existing = make_streak(current_streak=6, longest_streak=6, last_activity_date=yesterday)
    mock_db.execute.return_value = make_execute_result(scalar=existing)

    result = await update_user_streak(1, mock_db)

    assert result.current_streak == 7
    assert result.longest_streak == 7


async def test_badge_awarded_at_7_days(mock_db):
    """When streak hits 7, badge streak_7 is awarded."""
    existing_streak = make_streak(current_streak=7, longest_streak=7)
    streak_result = make_execute_result(scalar=existing_streak)
    badge_result = make_execute_result(scalars_list=[])
    mock_db.execute.side_effect = [streak_result, badge_result]

    badges = await check_and_award_badges(1, mock_db)

    assert len(badges) == 1
    mock_db.add.assert_called_once()
    added_badge = mock_db.add.call_args[0][0]
    assert added_badge.badge_type == BadgeType.streak_7.value


async def test_badge_not_awarded_twice(mock_db):
    """When badge already exists for user, don't insert again."""
    existing_streak = make_streak(current_streak=7, longest_streak=7)
    existing_badge = MagicMock(spec=UserBadge)
    existing_badge.badge_type = "streak_7"

    streak_result = make_execute_result(scalar=existing_streak)
    badge_result = make_execute_result(scalars_list=[existing_badge])
    mock_db.execute.side_effect = [streak_result, badge_result]

    badges = await check_and_award_badges(1, mock_db)

    assert len(badges) == 0
    mock_db.add.assert_not_called()


async def test_get_streak_returns_zero_for_new_user(mock_db):
    """When no streak row exists, get_user_streak returns current_streak=0."""
    streak_result = make_execute_result(scalar=None)
    badge_result = make_execute_result(scalars_list=[])
    mock_db.execute.side_effect = [streak_result, badge_result]

    streak, badges = await get_user_streak(1, mock_db)

    assert streak.current_streak == 0
    assert badges == []
