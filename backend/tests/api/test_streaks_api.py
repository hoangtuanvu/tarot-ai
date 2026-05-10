"""TDD tests for GET /streaks/ and POST /streaks/ping endpoints."""
import pytest
from datetime import date, datetime
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api.v1.streaks import router as streaks_router
from app.db.models import get_db
from app.core.security import get_current_user_id


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def make_fake_streak(**kwargs) -> MagicMock:
    m = MagicMock()
    m.user_id = kwargs.get("user_id", 42)
    m.current_streak = kwargs.get("current_streak", 5)
    m.longest_streak = kwargs.get("longest_streak", 10)
    m.last_activity_date = kwargs.get("last_activity_date", date(2026, 4, 30))
    return m


def make_fake_badge(badge_type: str = "streak_7") -> MagicMock:
    b = MagicMock()
    b.badge_type = badge_type
    b.earned_at = datetime(2026, 4, 28)
    return b


def make_mock_db() -> MagicMock:
    db = AsyncMock()
    db.execute = AsyncMock()
    db.commit = AsyncMock()
    db.refresh = AsyncMock()
    db.add = MagicMock()
    return db


def build_app(user_id: int | None = 42) -> FastAPI:
    app = FastAPI()
    app.include_router(streaks_router, prefix="/streaks")
    mock_db = make_mock_db()
    app.dependency_overrides[get_db] = lambda: mock_db
    app.dependency_overrides[get_current_user_id] = lambda: user_id
    app._test_db = mock_db
    return app


# ---------------------------------------------------------------------------
# Test 1: GET /streaks/ returns streak data
# ---------------------------------------------------------------------------

def test_get_streak_returns_200():
    app = build_app(user_id=42)
    fake_streak = make_fake_streak()
    fake_badge = make_fake_badge("streak_7")

    with patch(
        "app.api.v1.streaks.get_user_streak",
        new=AsyncMock(return_value=(fake_streak, [fake_badge])),
    ):
        client = TestClient(app)
        response = client.get("/streaks/")

    assert response.status_code == 200
    data = response.json()
    assert data["current_streak"] == 5
    assert data["longest_streak"] == 10
    assert isinstance(data["badges"], list)
    assert data["badges"][0]["badge_type"] == "streak_7"


# ---------------------------------------------------------------------------
# Test 2: POST /streaks/ping returns StreakPingResponse with newly_earned_badges
# ---------------------------------------------------------------------------

def test_ping_streak_returns_pong():
    app = build_app(user_id=42)
    fake_streak = make_fake_streak(current_streak=6)
    new_badge = make_fake_badge("streak_7")

    with (
        patch("app.api.v1.streaks.update_user_streak", new=AsyncMock(return_value=fake_streak)),
        patch("app.api.v1.streaks.check_and_award_badges", new=AsyncMock(return_value=[new_badge])),
        patch(
            "app.api.v1.streaks.get_user_streak",
            new=AsyncMock(return_value=(fake_streak, [new_badge])),
        ),
    ):
        client = TestClient(app)
        response = client.post("/streaks/ping")

    assert response.status_code == 200
    data = response.json()
    assert data["current_streak"] == 6
    assert isinstance(data["newly_earned_badges"], list)
    assert data["newly_earned_badges"][0]["badge_type"] == "streak_7"
