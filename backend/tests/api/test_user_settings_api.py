"""TDD tests for GET /settings/ and PATCH /settings/ endpoints."""
import pytest
from datetime import datetime
from unittest.mock import AsyncMock, MagicMock

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api.v1.user_settings import router as user_settings_router
from app.db.models import get_db
from app.core.security import get_current_user_id


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def make_fake_settings(**kwargs) -> MagicMock:
    m = MagicMock()
    m.id = kwargs.get("id", 1)
    m.user_id = kwargs.get("user_id", 42)
    m.notification_morning_time = kwargs.get("notification_morning_time", "06:30")
    m.timezone = kwargs.get("timezone", "Asia/Ho_Chi_Minh")
    m.evening_reminder_enabled = kwargs.get("evening_reminder_enabled", True)
    m.notifications_enabled = kwargs.get("notifications_enabled", True)
    m.updated_at = kwargs.get("updated_at", datetime(2026, 4, 30))
    return m


def make_mock_db() -> MagicMock:
    db = AsyncMock()
    db.execute = AsyncMock()
    db.commit = AsyncMock()
    db.refresh = AsyncMock()
    db.add = MagicMock()
    return db


def build_app(user_id: int | None = 42) -> FastAPI:
    app = FastAPI()
    app.include_router(user_settings_router, prefix="/settings")
    mock_db = make_mock_db()
    app.dependency_overrides[get_db] = lambda: mock_db
    app.dependency_overrides[get_current_user_id] = lambda: user_id
    app._test_db = mock_db
    return app


def _wire_db_settings(app: FastAPI, settings_obj) -> None:
    """Make db.execute return a result that yields settings_obj."""
    result_mock = MagicMock()
    result_mock.scalar_one_or_none.return_value = settings_obj
    app._test_db.execute = AsyncMock(return_value=result_mock)


# ---------------------------------------------------------------------------
# Test 1: GET /settings/ returns UserSettingsResponse
# ---------------------------------------------------------------------------

def test_get_settings_returns_200():
    app = build_app(user_id=42)
    fake = make_fake_settings()
    _wire_db_settings(app, fake)

    client = TestClient(app)
    response = client.get("/settings/")

    assert response.status_code == 200
    data = response.json()
    assert data["user_id"] == 42
    assert data["notification_morning_time"] == "06:30"
    assert data["timezone"] == "Asia/Ho_Chi_Minh"


# ---------------------------------------------------------------------------
# Test 2: PATCH /settings/ with valid time updates setting
# ---------------------------------------------------------------------------

def test_patch_settings_updates_time():
    app = build_app(user_id=42)
    fake = make_fake_settings(notification_morning_time="09:30")
    _wire_db_settings(app, fake)

    client = TestClient(app)
    response = client.patch("/settings/", json={"notification_morning_time": "09:30"})

    assert response.status_code == 200
    assert app._test_db.commit.called


# ---------------------------------------------------------------------------
# Test 3: PATCH /settings/ with invalid time format returns 422
# ---------------------------------------------------------------------------

def test_patch_settings_invalid_time_returns_422():
    app = build_app(user_id=42)

    client = TestClient(app)
    response = client.patch("/settings/", json={"notification_morning_time": "25:99"})

    assert response.status_code == 422
