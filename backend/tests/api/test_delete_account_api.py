"""Tests for DELETE /auth/delete-account endpoint."""

import pytest
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api.v1.auth import router as auth_router
from app.db.models import get_db
from app.core.security import get_current_user_id


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _make_local_user(user_id: int = 42, password_hash: str | None = None) -> MagicMock:
    from app.models.user import AUTH_PROVIDER_EMAIL

    u = MagicMock()
    u.id = user_id
    u.email = f"user{user_id}@test.com"
    u.name = "Test User"
    u.is_admin = False
    u.email_verified = True
    u.auth_provider = AUTH_PROVIDER_EMAIL
    u.password_hash = password_hash or "$2b$12$fakehash"
    return u


def _make_google_user(user_id: int = 99) -> MagicMock:
    from app.models.user import AUTH_PROVIDER_GOOGLE

    u = MagicMock()
    u.id = user_id
    u.email = f"google{user_id}@gmail.com"
    u.name = "Google User"
    u.is_admin = False
    u.email_verified = True
    u.auth_provider = AUTH_PROVIDER_GOOGLE
    u.password_hash = None
    return u


def _make_mock_db() -> MagicMock:
    db = AsyncMock()
    db.execute = AsyncMock()
    db.commit = AsyncMock()
    db.add = MagicMock()
    return db


def _build_app(user_id: int | None = 42, mock_db: MagicMock | None = None) -> FastAPI:
    app = FastAPI()
    app.include_router(auth_router, prefix="/auth")
    db = mock_db or _make_mock_db()
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[get_current_user_id] = lambda: user_id
    app._test_db = db
    return app


def _wire_user(app: FastAPI, user: MagicMock) -> None:
    """Make db.execute return user on first call (SELECT User), empty on rest."""
    user_result = MagicMock()
    user_result.scalar_one_or_none.return_value = user

    # reading ids result
    reading_result = MagicMock()
    reading_result.fetchall.return_value = []

    # daily numerology reading ids result
    dnr_result = MagicMock()
    dnr_result.fetchall.return_value = []

    # execute returns: [user_result, reading_result, dnr_result, ...deletes...]
    app._test_db.execute = AsyncMock(
        side_effect=[user_result, reading_result, dnr_result]
        + [AsyncMock()] * 20  # remaining bulk deletes
    )


# ---------------------------------------------------------------------------
# Test 1: Unauthenticated request is rejected
# ---------------------------------------------------------------------------


def test_delete_account_requires_auth():
    app = _build_app(user_id=None)
    client = TestClient(app)
    response = client.request("DELETE", "/auth/delete-account", json={})
    assert response.status_code == 401


# ---------------------------------------------------------------------------
# Test 2: Local account — missing password returns 400
# ---------------------------------------------------------------------------


def test_delete_account_local_requires_password():
    db = _make_mock_db()
    user = _make_local_user()
    user_result = MagicMock()
    user_result.scalar_one_or_none.return_value = user
    db.execute = AsyncMock(return_value=user_result)

    app = _build_app(user_id=42, mock_db=db)
    client = TestClient(app)

    response = client.request("DELETE", "/auth/delete-account", json={})
    assert response.status_code == 400
    assert "password" in response.json()["detail"].lower()


# ---------------------------------------------------------------------------
# Test 3: Local account — wrong password returns 401
# ---------------------------------------------------------------------------


def test_delete_account_local_wrong_password():
    db = _make_mock_db()
    user = _make_local_user()
    user_result = MagicMock()
    user_result.scalar_one_or_none.return_value = user
    db.execute = AsyncMock(return_value=user_result)

    app = _build_app(user_id=42, mock_db=db)

    with patch("app.api.v1.auth._verify_password", return_value=False):
        client = TestClient(app)
        response = client.request(
            "DELETE", "/auth/delete-account", json={"password": "wrongpass"}
        )

    assert response.status_code == 401
    assert "incorrect" in response.json()["detail"].lower()


# ---------------------------------------------------------------------------
# Test 4: Local account — correct password deletes account (204)
# ---------------------------------------------------------------------------


def test_delete_account_local_correct_password():
    db = _make_mock_db()
    user = _make_local_user()

    user_result = MagicMock()
    user_result.scalar_one_or_none.return_value = user

    reading_result = MagicMock()
    reading_result.fetchall.return_value = []

    dnr_result = MagicMock()
    dnr_result.fetchall.return_value = []

    db.execute = AsyncMock(
        side_effect=[user_result, reading_result, dnr_result] + [MagicMock()] * 20
    )

    app = _build_app(user_id=42, mock_db=db)

    with patch("app.api.v1.auth._verify_password", return_value=True):
        client = TestClient(app)
        response = client.request(
            "DELETE", "/auth/delete-account", json={"password": "correctpass"}
        )

    assert response.status_code == 204
    db.commit.assert_called_once()


# ---------------------------------------------------------------------------
# Test 5: Google account — no password needed (204)
# ---------------------------------------------------------------------------


def test_delete_account_google_no_password_needed():
    db = _make_mock_db()
    user = _make_google_user()

    user_result = MagicMock()
    user_result.scalar_one_or_none.return_value = user

    reading_result = MagicMock()
    reading_result.fetchall.return_value = []

    dnr_result = MagicMock()
    dnr_result.fetchall.return_value = []

    db.execute = AsyncMock(
        side_effect=[user_result, reading_result, dnr_result] + [MagicMock()] * 20
    )

    app = _build_app(user_id=99, mock_db=db)
    client = TestClient(app)

    response = client.request("DELETE", "/auth/delete-account", json={})
    assert response.status_code == 204
    db.commit.assert_called_once()


# ---------------------------------------------------------------------------
# Test 6: User not found returns 404
# ---------------------------------------------------------------------------


def test_delete_account_user_not_found():
    db = _make_mock_db()
    user_result = MagicMock()
    user_result.scalar_one_or_none.return_value = None
    db.execute = AsyncMock(return_value=user_result)

    app = _build_app(user_id=999, mock_db=db)
    client = TestClient(app)

    response = client.request("DELETE", "/auth/delete-account", json={})
    assert response.status_code == 404


# ---------------------------------------------------------------------------
# Test 7: With readings — reading_cards and reading_shares are also deleted
# ---------------------------------------------------------------------------


def test_delete_account_cascades_readings():
    db = _make_mock_db()
    user = _make_google_user(user_id=7)

    user_result = MagicMock()
    user_result.scalar_one_or_none.return_value = user

    reading_result = MagicMock()
    reading_result.fetchall.return_value = [(101,), (102,)]  # two readings

    dnr_result = MagicMock()
    dnr_result.fetchall.return_value = []

    db.execute = AsyncMock(
        side_effect=[user_result, reading_result, dnr_result] + [MagicMock()] * 20
    )

    app = _build_app(user_id=7, mock_db=db)
    client = TestClient(app)

    response = client.request("DELETE", "/auth/delete-account", json={})
    assert response.status_code == 204
    # execute should be called multiple times (user lookup + reads + deletes)
    assert db.execute.call_count >= 5
