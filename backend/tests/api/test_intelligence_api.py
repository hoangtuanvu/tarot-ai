"""TDD tests for GET /intelligence/* endpoints."""
from datetime import date
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api.v1.intelligence import router as intelligence_router
from app.db.models import get_db
from app.core.security import get_current_user_id
from app.services.intelligence_service import IntelligenceService


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def make_mock_db() -> MagicMock:
    db = AsyncMock()
    db.execute = AsyncMock()
    db.commit = AsyncMock()
    db.refresh = AsyncMock()
    db.add = MagicMock()
    return db


def _make_daily_response():
    from app.schemas.intelligence import (
        DailyContextResponse, GreetingContext, CardOfDayContext
    )
    return DailyContextResponse(
        greeting_context=GreetingContext(
            personal_day_number=3,
            personal_day_insight_vi="Ngày sáng tạo",
            personal_day_insight_en="Creative day",
        ),
        card_of_day=CardOfDayContext(name="The Star", image_url=None, keywords=["hope"]),
        today_energy_message_vi="Tốt",
        today_energy_message_en="Good",
        last_emotion_today="peaceful",
        streak_current=5,
        recommended_next_step="heal",
    )


def _make_weekly_response():
    from app.schemas.intelligence import WeeklySynthesisResponse, TopEmotion
    return WeeklySynthesisResponse(
        week_start=date(2026, 5, 4),
        week_end=date(2026, 5, 10),
        top_emotions=[TopEmotion(emotion="anxious", count=3)],
        content_vi="Tuần tốt",
        content_en="Good week",
        action_suggestions_vi=["a", "b", "c"],
        action_suggestions_en=["a", "b", "c"],
    )


def _make_patterns_response():
    from app.schemas.intelligence import PatternsResponse, TopEmotion
    return PatternsResponse(
        emotion_trend=[TopEmotion(emotion="peaceful", count=5)],
        peak_activity_hour=21,
        most_used_spread="three_card",
        total_readings_30d=10,
        total_journals_30d=15,
        consistency_score=0.7,
    )


def build_app(user_id: int | None = 42) -> FastAPI:
    """Create a minimal FastAPI instance with only the intelligence router."""
    app = FastAPI()
    app.include_router(intelligence_router, prefix="/intelligence")
    mock_db = make_mock_db()
    app.dependency_overrides[get_db] = lambda: mock_db
    app.dependency_overrides[get_current_user_id] = lambda: user_id
    app._test_db = mock_db  # expose for assertions
    return app


# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------

def test_daily_context_returns_200():
    """GET /daily-context returns 200 and correct shape."""
    app = build_app(user_id=42)
    fake_response = _make_daily_response()
    with patch.object(IntelligenceService, "get_daily_context", new=AsyncMock(return_value=fake_response)):
        client = TestClient(app)
        r = client.get("/intelligence/daily-context")
    assert r.status_code == 200
    data = r.json()
    assert data["recommended_next_step"] == "heal"
    assert data["streak_current"] == 5


def test_daily_context_requires_auth():
    """GET /daily-context without auth returns 401."""
    app = build_app(user_id=None)
    client = TestClient(app)
    r = client.get("/intelligence/daily-context")
    assert r.status_code == 401


def test_weekly_synthesis_returns_200():
    """GET /weekly-synthesis returns 200 with correct shape."""
    app = build_app(user_id=42)
    fake_response = _make_weekly_response()
    with patch.object(IntelligenceService, "get_weekly_synthesis", new=AsyncMock(return_value=fake_response)):
        client = TestClient(app)
        r = client.get("/intelligence/weekly-synthesis")
    assert r.status_code == 200
    data = r.json()
    assert data["content_en"] == "Good week"


def test_weekly_synthesis_requires_auth():
    """GET /weekly-synthesis without auth returns 401."""
    app = build_app(user_id=None)
    client = TestClient(app)
    r = client.get("/intelligence/weekly-synthesis")
    assert r.status_code == 401


def test_patterns_returns_200():
    """GET /patterns returns 200 with correct shape."""
    app = build_app(user_id=42)
    fake_response = _make_patterns_response()
    with patch.object(IntelligenceService, "get_patterns", new=AsyncMock(return_value=fake_response)):
        client = TestClient(app)
        r = client.get("/intelligence/patterns")
    assert r.status_code == 200
    data = r.json()
    assert data["peak_activity_hour"] == 21
    assert data["consistency_score"] == pytest.approx(0.7)


def test_patterns_requires_auth():
    """GET /patterns without auth returns 401."""
    app = build_app(user_id=None)
    client = TestClient(app)
    r = client.get("/intelligence/patterns")
    assert r.status_code == 401
