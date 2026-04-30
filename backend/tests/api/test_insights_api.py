"""TDD tests for GET/PATCH/POST /insights/* endpoints."""
import pytest
from datetime import date, datetime
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api.v1.insights import router as insights_router
from app.db.models import get_db
from app.core.security import get_current_user_id


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def make_fake_insight(insight_id: int = 1) -> MagicMock:
    m = MagicMock()
    m.id = insight_id
    m.user_id = 42
    m.date = date.today()
    m.insight_type = "daily"
    m.content_vi = "Nội dung"
    m.content_en = "Content"
    m.action_suggestions_vi = ["a", "b", "c"]
    m.action_suggestions_en = ["a", "b", "c"]
    m.source_data = {}
    m.card_of_day_id = None
    m.card_of_day_reversed = False
    m.morning_prompt_vi = "Câu hỏi"
    m.morning_prompt_en = "Question"
    m.is_read = False
    m.created_at = datetime(2026, 4, 30)
    m.card_of_day = None
    return m


def make_mock_db() -> MagicMock:
    db = AsyncMock()
    db.execute = AsyncMock()
    db.commit = AsyncMock()
    db.refresh = AsyncMock()
    db.add = MagicMock()
    return db


def build_app(user_id: int | None = 42) -> FastAPI:
    """Create a minimal FastAPI instance with only the insights router."""
    app = FastAPI()
    app.include_router(insights_router, prefix="/insights")
    mock_db = make_mock_db()
    app.dependency_overrides[get_db] = lambda: mock_db
    app.dependency_overrides[get_current_user_id] = lambda: user_id
    app._test_db = mock_db  # expose for assertions
    return app


# ---------------------------------------------------------------------------
# Test 1: GET /insights/today returns 200 with DailyInsightResponse shape
# ---------------------------------------------------------------------------

def test_get_today_insight_returns_200():
    app = build_app(user_id=42)
    fake = make_fake_insight()

    with patch("app.api.v1.insights.get_or_create_daily_insight", new=AsyncMock(return_value=fake)):
        client = TestClient(app)
        response = client.get("/insights/today")

    assert response.status_code == 200
    data = response.json()
    assert data["id"] == 1
    assert data["insight_type"] == "daily"
    assert data["is_read"] is False


# ---------------------------------------------------------------------------
# Test 2: GET /insights/today without auth returns 401
# ---------------------------------------------------------------------------

def test_get_today_insight_requires_auth():
    app = build_app(user_id=None)

    with patch("app.api.v1.insights.get_or_create_daily_insight", new=AsyncMock()):
        client = TestClient(app)
        response = client.get("/insights/today")

    assert response.status_code == 401


# ---------------------------------------------------------------------------
# Test 3: PATCH /insights/{id}/read returns 200
# ---------------------------------------------------------------------------

def test_mark_insight_read_returns_200():
    app = build_app(user_id=42)
    fake = make_fake_insight(insight_id=7)

    result_mock = MagicMock()
    result_mock.scalar_one_or_none.return_value = fake
    app._test_db.execute = AsyncMock(return_value=result_mock)

    client = TestClient(app)
    response = client.patch("/insights/7/read")

    assert response.status_code == 200
    data = response.json()
    assert data["id"] == 7
    assert app._test_db.commit.called


# ---------------------------------------------------------------------------
# Test 4: POST /insights/generate-daily returns 202
# ---------------------------------------------------------------------------

def test_generate_daily_returns_202():
    app = build_app(user_id=42)

    with patch("app.api.v1.insights.get_or_create_daily_insight", new=AsyncMock()):
        client = TestClient(app)
        response = client.post("/insights/generate-daily")

    assert response.status_code == 202
    assert "message" in response.json()
