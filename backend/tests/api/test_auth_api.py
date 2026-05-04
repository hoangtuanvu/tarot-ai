"""Comprehensive tests for the auth API endpoints.

Covers: register, login, verify-otp, resend-otp, forgot-password,
        reset-password, signin-google, signin-apple, signout.

All external I/O (DB, email, Google/Apple network calls) is mocked so
the suite runs fully offline and instantly.
"""

import pytest
from datetime import datetime, timedelta
from unittest.mock import AsyncMock, MagicMock, patch, ANY

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api.v1.auth import router as auth_router, OTP_TTL_MINUTES
from app.db.models import get_db
from app.core.security import get_current_user_id
from app.models.user import (
    AUTH_PROVIDER_EMAIL,
    AUTH_PROVIDER_GOOGLE,
    AUTH_PROVIDER_APPLE,
)

# Import all models so SQLAlchemy can configure mappers (resolves string-based
# relationship references like relationship("Card") in ReadingCard, etc.)
import app.models.card  # noqa: F401
import app.models.deck  # noqa: F401
import app.models.reading  # noqa: F401
import app.models.reading_card  # noqa: F401
import app.models.reading_share  # noqa: F401
import app.models.journal  # noqa: F401
import app.models.gratitude  # noqa: F401
import app.models.numerology  # noqa: F401
import app.models.daily_insight  # noqa: F401
import app.models.user_settings  # noqa: F401
import app.models.user_streak  # noqa: F401
import app.models.user_badge  # noqa: F401


# ──────────────────────────────────────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────────────────────────────────────

def _make_db() -> MagicMock:
    db = AsyncMock()
    db.execute = AsyncMock()
    db.commit = AsyncMock()
    db.add = MagicMock()
    return db


def _scalar_result(value) -> MagicMock:
    r = MagicMock()
    r.scalar_one_or_none.return_value = value
    return r


def _make_user(
    user_id: int = 1,
    email: str = "test@example.com",
    name: str = "Test User",
    password_hash: str | None = None,
    auth_provider: str = AUTH_PROVIDER_EMAIL,
    email_verified: bool = True,
    email_verification_code: str | None = None,
    email_verification_expires: datetime | None = None,
    is_admin: bool = False,
) -> MagicMock:
    u = MagicMock()
    u.id = user_id
    u.email = email
    u.name = name
    u.password_hash = password_hash or "$2b$12$fakehash"
    u.auth_provider = auth_provider
    u.email_verified = email_verified
    u.email_verification_code = email_verification_code
    u.email_verification_expires = email_verification_expires
    u.is_admin = is_admin
    return u


def _build_app(
    user_id_for_jwt: int | None = 1,
    mock_db: MagicMock | None = None,
) -> tuple[FastAPI, MagicMock]:
    app = FastAPI()
    app.include_router(auth_router, prefix="/auth")
    db = mock_db or _make_db()
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[get_current_user_id] = lambda: user_id_for_jwt
    return app, db


# ──────────────────────────────────────────────────────────────────────────────
# POST /auth/register
# ──────────────────────────────────────────────────────────────────────────────


class TestRegister:
    """POST /auth/register"""

    def test_register_new_user_returns_202(self):
        db = _make_db()
        db.execute = AsyncMock(return_value=_scalar_result(None))  # no existing user
        app, _ = _build_app(mock_db=db)

        with patch("app.api.v1.auth.email_service.send_otp_email", new_callable=AsyncMock):
            client = TestClient(app)
            resp = client.post(
                "/auth/register",
                json={"email": "new@example.com", "password": "Password1!"},
            )

        assert resp.status_code == 200
        body = resp.json()
        assert body["email_verification_required"] is True
        assert "new@example.com" in body["email"]

    def test_register_existing_verified_user_returns_400(self):
        db = _make_db()
        existing = _make_user(email_verified=True)
        db.execute = AsyncMock(return_value=_scalar_result(existing))
        app, _ = _build_app(mock_db=db)

        client = TestClient(app)
        resp = client.post(
            "/auth/register",
            json={"email": "test@example.com", "password": "Password1!"},
        )

        assert resp.status_code == 400
        assert "already exists" in resp.json()["detail"].lower()

    def test_register_existing_unverified_user_reuses_row(self):
        """Re-registration of unverified user should update OTP, not create dup."""
        db = _make_db()
        unverified = _make_user(email_verified=False)
        db.execute = AsyncMock(return_value=_scalar_result(unverified))
        app, _ = _build_app(mock_db=db)

        with patch("app.api.v1.auth.email_service.send_otp_email", new_callable=AsyncMock):
            client = TestClient(app)
            resp = client.post(
                "/auth/register",
                json={"email": "test@example.com", "password": "NewPass123"},
            )

        assert resp.status_code == 200
        # db.add must NOT have been called — we reuse the existing row
        db.add.assert_not_called()

    def test_register_password_too_short_returns_422(self):
        app, _ = _build_app()
        client = TestClient(app)
        resp = client.post(
            "/auth/register",
            json={"email": "user@example.com", "password": "short"},
        )
        assert resp.status_code == 422

    def test_register_invalid_email_returns_422(self):
        app, _ = _build_app()
        client = TestClient(app)
        resp = client.post(
            "/auth/register",
            json={"email": "not-an-email", "password": "Password123"},
        )
        assert resp.status_code == 422

    def test_register_email_send_failure_returns_503(self):
        db = _make_db()
        db.execute = AsyncMock(return_value=_scalar_result(None))
        app, _ = _build_app(mock_db=db)

        with patch(
            "app.api.v1.auth.email_service.send_otp_email",
            new_callable=AsyncMock,
            side_effect=RuntimeError("SMTP down"),
        ):
            client = TestClient(app)
            resp = client.post(
                "/auth/register",
                json={"email": "a@b.com", "password": "Password1!"},
            )

        assert resp.status_code == 503


# ──────────────────────────────────────────────────────────────────────────────
# POST /auth/login
# ──────────────────────────────────────────────────────────────────────────────


class TestLogin:
    """POST /auth/login"""

    def test_login_valid_credentials_returns_token(self):
        db = _make_db()
        user = _make_user(email_verified=True)
        db.execute = AsyncMock(return_value=_scalar_result(user))
        app, _ = _build_app(mock_db=db)

        with patch("app.api.v1.auth._verify_password", return_value=True):
            client = TestClient(app)
            resp = client.post(
                "/auth/login",
                json={"email": "test@example.com", "password": "correctpw"},
            )

        assert resp.status_code == 200
        body = resp.json()
        assert "access_token" in body
        assert body["token_type"] == "bearer"
        assert body["email"] == "test@example.com"

    def test_login_wrong_password_returns_401(self):
        db = _make_db()
        user = _make_user(email_verified=True)
        db.execute = AsyncMock(return_value=_scalar_result(user))
        app, _ = _build_app(mock_db=db)

        with patch("app.api.v1.auth._verify_password", return_value=False):
            client = TestClient(app)
            resp = client.post(
                "/auth/login",
                json={"email": "test@example.com", "password": "wrongpw"},
            )

        assert resp.status_code == 401

    def test_login_nonexistent_user_returns_401(self):
        db = _make_db()
        db.execute = AsyncMock(return_value=_scalar_result(None))
        app, _ = _build_app(mock_db=db)

        client = TestClient(app)
        resp = client.post(
            "/auth/login",
            json={"email": "nobody@example.com", "password": "anything"},
        )
        assert resp.status_code == 401

    def test_login_unverified_email_issues_otp_and_returns_403(self):
        db = _make_db()
        user = _make_user(email_verified=False, auth_provider=AUTH_PROVIDER_EMAIL)
        db.execute = AsyncMock(return_value=_scalar_result(user))
        app, _ = _build_app(mock_db=db)

        with (
            patch("app.api.v1.auth._verify_password", return_value=True),
            patch("app.api.v1.auth.email_service.send_otp_email", new_callable=AsyncMock),
        ):
            client = TestClient(app)
            resp = client.post(
                "/auth/login",
                json={"email": "test@example.com", "password": "correctpw"},
            )

        assert resp.status_code == 403
        assert resp.json()["detail"] == "email_not_verified"

    def test_login_oauth_account_blocks_password_login(self):
        db = _make_db()
        user = _make_user(auth_provider=AUTH_PROVIDER_GOOGLE, password_hash=None)
        user.password_hash = None
        db.execute = AsyncMock(return_value=_scalar_result(user))
        app, _ = _build_app(mock_db=db)

        client = TestClient(app)
        resp = client.post(
            "/auth/login",
            json={"email": "google@example.com", "password": "somepass"},
        )
        assert resp.status_code == 400
        assert "social sign-in" in resp.json()["detail"].lower()

    def test_login_lang_header_used_for_otp_email(self):
        """The OTP email for unverified user should use the request Accept-Language."""
        db = _make_db()
        user = _make_user(email_verified=False, auth_provider=AUTH_PROVIDER_EMAIL)
        db.execute = AsyncMock(return_value=_scalar_result(user))
        app, _ = _build_app(mock_db=db)

        send_mock = AsyncMock()
        with (
            patch("app.api.v1.auth._verify_password", return_value=True),
            patch("app.api.v1.auth.email_service.send_otp_email", send_mock),
        ):
            client = TestClient(app)
            resp = client.post(
                "/auth/login",
                json={"email": "test@example.com", "password": "correctpw"},
                headers={"Accept-Language": "en"},
            )

        assert resp.status_code == 403
        send_mock.assert_awaited_once()
        _, call_kwargs = send_mock.call_args
        # Ensure lang='en' was passed, NOT the old hardcoded 'vi'
        assert call_kwargs.get("lang") == "en" or send_mock.call_args[0][3] == "en"


# ──────────────────────────────────────────────────────────────────────────────
# POST /auth/verify-otp
# ──────────────────────────────────────────────────────────────────────────────


class TestVerifyOtp:
    """POST /auth/verify-otp"""

    def _fresh_otp_user(self) -> MagicMock:
        return _make_user(
            email_verified=False,
            email_verification_code="123456",
            email_verification_expires=datetime.utcnow() + timedelta(minutes=5),
        )

    def test_correct_otp_returns_token(self):
        db = _make_db()
        user = self._fresh_otp_user()
        db.execute = AsyncMock(return_value=_scalar_result(user))
        app, _ = _build_app(mock_db=db)

        resp = TestClient(app).post(
            "/auth/verify-otp",
            json={"email": "test@example.com", "code": "123456"},
        )

        assert resp.status_code == 200
        body = resp.json()
        assert "access_token" in body
        assert body["email_verified"] is True

    def test_incorrect_otp_returns_400(self):
        db = _make_db()
        user = self._fresh_otp_user()
        db.execute = AsyncMock(return_value=_scalar_result(user))
        app, _ = _build_app(mock_db=db)

        resp = TestClient(app).post(
            "/auth/verify-otp",
            json={"email": "test@example.com", "code": "000000"},
        )

        assert resp.status_code == 400

    def test_expired_otp_returns_400(self):
        db = _make_db()
        user = _make_user(
            email_verified=False,
            email_verification_code="123456",
            email_verification_expires=datetime.utcnow() - timedelta(minutes=1),
        )
        db.execute = AsyncMock(return_value=_scalar_result(user))
        app, _ = _build_app(mock_db=db)

        resp = TestClient(app).post(
            "/auth/verify-otp",
            json={"email": "test@example.com", "code": "123456"},
        )

        assert resp.status_code == 400
        assert "expired" in resp.json()["detail"].lower()

    def test_already_verified_user_returns_token_idempotent(self):
        """Re-verifying an already-verified account should return a fresh JWT."""
        db = _make_db()
        user = _make_user(email_verified=True)
        db.execute = AsyncMock(return_value=_scalar_result(user))
        app, _ = _build_app(mock_db=db)

        resp = TestClient(app).post(
            "/auth/verify-otp",
            json={"email": "test@example.com", "code": "123456"},
        )

        assert resp.status_code == 200
        assert "access_token" in resp.json()

    def test_nonexistent_email_returns_404(self):
        db = _make_db()
        db.execute = AsyncMock(return_value=_scalar_result(None))
        app, _ = _build_app(mock_db=db)

        resp = TestClient(app).post(
            "/auth/verify-otp",
            json={"email": "ghost@example.com", "code": "123456"},
        )
        assert resp.status_code == 404


# ──────────────────────────────────────────────────────────────────────────────
# POST /auth/resend-otp
# ──────────────────────────────────────────────────────────────────────────────


class TestResendOtp:
    """POST /auth/resend-otp — always returns 200 to prevent email enumeration."""

    def test_resend_for_existing_unverified_user_sends_email(self):
        db = _make_db()
        user = _make_user(email_verified=False)
        db.execute = AsyncMock(return_value=_scalar_result(user))
        app, _ = _build_app(mock_db=db)

        send_mock = AsyncMock()
        with patch("app.api.v1.auth.email_service.send_otp_email", send_mock):
            resp = TestClient(app).post(
                "/auth/resend-otp", json={"email": "test@example.com"}
            )

        assert resp.status_code == 200
        send_mock.assert_awaited_once()

    def test_resend_for_unknown_email_still_returns_200(self):
        """Must not reveal whether the email is registered."""
        db = _make_db()
        db.execute = AsyncMock(return_value=_scalar_result(None))
        app, _ = _build_app(mock_db=db)

        resp = TestClient(app).post(
            "/auth/resend-otp", json={"email": "nobody@example.com"}
        )
        assert resp.status_code == 200

    def test_resend_for_already_verified_user_does_not_send(self):
        db = _make_db()
        user = _make_user(email_verified=True)
        db.execute = AsyncMock(return_value=_scalar_result(user))
        app, _ = _build_app(mock_db=db)

        send_mock = AsyncMock()
        with patch("app.api.v1.auth.email_service.send_otp_email", send_mock):
            resp = TestClient(app).post(
                "/auth/resend-otp", json={"email": "test@example.com"}
            )

        assert resp.status_code == 200
        send_mock.assert_not_awaited()


# ──────────────────────────────────────────────────────────────────────────────
# POST /auth/forgot-password
# ──────────────────────────────────────────────────────────────────────────────


class TestForgotPassword:
    """POST /auth/forgot-password — always returns 200."""

    def test_known_email_sends_reset_email(self):
        db = _make_db()
        user = _make_user(auth_provider=AUTH_PROVIDER_EMAIL)
        db.execute = AsyncMock(return_value=_scalar_result(user))
        app, _ = _build_app(mock_db=db)

        send_mock = AsyncMock()
        with patch("app.api.v1.auth.email_service.send_password_reset_email", send_mock):
            resp = TestClient(app).post(
                "/auth/forgot-password", json={"email": "test@example.com"}
            )

        assert resp.status_code == 200
        send_mock.assert_awaited_once()

    def test_unknown_email_still_returns_200(self):
        db = _make_db()
        db.execute = AsyncMock(return_value=_scalar_result(None))
        app, _ = _build_app(mock_db=db)

        resp = TestClient(app).post(
            "/auth/forgot-password", json={"email": "ghost@example.com"}
        )
        assert resp.status_code == 200

    def test_oauth_account_does_not_send_reset_email(self):
        """Google/Apple users cannot reset via email."""
        db = _make_db()
        user = _make_user(auth_provider=AUTH_PROVIDER_GOOGLE, password_hash=None)
        db.execute = AsyncMock(return_value=_scalar_result(user))
        app, _ = _build_app(mock_db=db)

        send_mock = AsyncMock()
        with patch("app.api.v1.auth.email_service.send_password_reset_email", send_mock):
            resp = TestClient(app).post(
                "/auth/forgot-password", json={"email": "google@example.com"}
            )

        assert resp.status_code == 200
        send_mock.assert_not_awaited()


# ──────────────────────────────────────────────────────────────────────────────
# POST /auth/reset-password
# ──────────────────────────────────────────────────────────────────────────────


class TestResetPassword:
    """POST /auth/reset-password"""

    def _reset_user(self) -> MagicMock:
        return _make_user(
            auth_provider=AUTH_PROVIDER_EMAIL,
            email_verified=True,
            email_verification_code="654321",
            email_verification_expires=datetime.utcnow() + timedelta(minutes=5),
        )

    def test_correct_code_resets_password_and_returns_token(self):
        db = _make_db()
        user = self._reset_user()
        db.execute = AsyncMock(return_value=_scalar_result(user))
        app, _ = _build_app(mock_db=db)

        resp = TestClient(app).post(
            "/auth/reset-password",
            json={
                "email": "test@example.com",
                "code": "654321",
                "new_password": "NewSecure123!",
            },
        )

        assert resp.status_code == 200
        body = resp.json()
        assert "access_token" in body
        # OTP columns should be cleared
        assert user.email_verification_code is None
        assert user.email_verification_expires is None

    def test_wrong_code_returns_400(self):
        db = _make_db()
        user = self._reset_user()
        db.execute = AsyncMock(return_value=_scalar_result(user))
        app, _ = _build_app(mock_db=db)

        resp = TestClient(app).post(
            "/auth/reset-password",
            json={
                "email": "test@example.com",
                "code": "000000",
                "new_password": "NewSecure123!",
            },
        )
        assert resp.status_code == 400

    def test_expired_code_returns_400(self):
        db = _make_db()
        user = _make_user(
            auth_provider=AUTH_PROVIDER_EMAIL,
            email_verification_code="654321",
            email_verification_expires=datetime.utcnow() - timedelta(minutes=1),
        )
        db.execute = AsyncMock(return_value=_scalar_result(user))
        app, _ = _build_app(mock_db=db)

        resp = TestClient(app).post(
            "/auth/reset-password",
            json={
                "email": "test@example.com",
                "code": "654321",
                "new_password": "NewSecure123!",
            },
        )
        assert resp.status_code == 400
        assert "expired" in resp.json()["detail"].lower()

    def test_password_too_short_returns_422(self):
        app, _ = _build_app()
        resp = TestClient(app).post(
            "/auth/reset-password",
            json={"email": "test@example.com", "code": "654321", "new_password": "short"},
        )
        assert resp.status_code == 422

    def test_nonexistent_user_returns_400(self):
        db = _make_db()
        db.execute = AsyncMock(return_value=_scalar_result(None))
        app, _ = _build_app(mock_db=db)

        resp = TestClient(app).post(
            "/auth/reset-password",
            json={
                "email": "ghost@example.com",
                "code": "654321",
                "new_password": "NewSecure123!",
            },
        )
        assert resp.status_code == 400


# ──────────────────────────────────────────────────────────────────────────────
# POST /auth/signin-google
# ──────────────────────────────────────────────────────────────────────────────


class TestSignInGoogle:
    """POST /auth/signin-google"""

    _VALID_CLAIMS = {
        "email": "googleuser@gmail.com",
        "name": "Google User",
        "aud": "test-google-client-id",
        "sub": "google-uid-123",
    }

    def _mock_google_verify(self, claims: dict | None = None):
        """Patch _verify_google_id_token to return claims without network call."""
        return patch(
            "app.api.v1.auth._verify_google_id_token",
            new_callable=AsyncMock,
            return_value=claims or self._VALID_CLAIMS,
        )

    def test_new_google_user_is_created(self):
        db = _make_db()
        db.execute = AsyncMock(return_value=_scalar_result(None))  # no existing user

        created_user = _make_user(
            email="googleuser@gmail.com",
            auth_provider=AUTH_PROVIDER_GOOGLE,
            email_verified=True,
            password_hash=None,
        )
        created_user.password_hash = None

        # After db.add + db.commit, simulate the user having an id
        def _add_side_effect(obj):
            obj.id = 42

        db.add.side_effect = _add_side_effect

        app, _ = _build_app(mock_db=db)

        with self._mock_google_verify():
            resp = TestClient(app).post(
                "/auth/signin-google", json={"id_token": "fake.google.token"}
            )

        assert resp.status_code == 200
        body = resp.json()
        assert body["email"] == "googleuser@gmail.com"
        assert "access_token" in body
        db.add.assert_called_once()

    def test_existing_google_user_is_returned(self):
        db = _make_db()
        user = _make_user(
            email="googleuser@gmail.com",
            auth_provider=AUTH_PROVIDER_GOOGLE,
            email_verified=True,
        )
        db.execute = AsyncMock(return_value=_scalar_result(user))
        app, _ = _build_app(mock_db=db)

        with self._mock_google_verify():
            resp = TestClient(app).post(
                "/auth/signin-google", json={"id_token": "fake.google.token"}
            )

        assert resp.status_code == 200
        assert resp.json()["email"] == "googleuser@gmail.com"
        db.add.assert_not_called()

    def test_invalid_token_returns_401(self):
        app, _ = _build_app()
        with patch(
            "app.api.v1.auth._verify_google_id_token",
            new_callable=AsyncMock,
            side_effect=__import__("fastapi").HTTPException(status_code=401, detail="bad token"),
        ):
            resp = TestClient(app).post(
                "/auth/signin-google", json={"id_token": "bad.token"}
            )
        assert resp.status_code == 401

    def test_email_account_upgraded_to_google(self):
        """An existing email/password user who signs in with Google gets provider updated."""
        db = _make_db()
        user = _make_user(auth_provider=AUTH_PROVIDER_EMAIL, email="googleuser@gmail.com")
        db.execute = AsyncMock(return_value=_scalar_result(user))
        app, _ = _build_app(mock_db=db)

        with self._mock_google_verify():
            resp = TestClient(app).post(
                "/auth/signin-google", json={"id_token": "fake.google.token"}
            )

        assert resp.status_code == 200
        assert user.auth_provider == AUTH_PROVIDER_GOOGLE

    def test_missing_id_token_returns_422(self):
        app, _ = _build_app()
        resp = TestClient(app).post(
            "/auth/signin-google", json={"email": "x@y.com", "name": "X"}
        )
        # id_token is required; schema should reject the request
        assert resp.status_code == 422


# ──────────────────────────────────────────────────────────────────────────────
# POST /auth/signout
# ──────────────────────────────────────────────────────────────────────────────


class TestSignOut:
    """POST /auth/signout"""

    def test_signout_authenticated_user(self):
        app, _ = _build_app(user_id_for_jwt=7)
        resp = TestClient(app).post("/auth/signout")
        assert resp.status_code == 200
        assert "message" in resp.json()

    def test_signout_unauthenticated_returns_401(self):
        app, _ = _build_app(user_id_for_jwt=None)
        resp = TestClient(app).post("/auth/signout")
        assert resp.status_code == 401


# ──────────────────────────────────────────────────────────────────────────────
# POST /auth/signin-apple
# ──────────────────────────────────────────────────────────────────────────────


class TestSignInApple:
    """POST /auth/signin-apple"""

    _APPLE_PAYLOAD = {
        "sub": "apple-uid-999",
        "email": "appleuser@privaterelay.appleid.com",
        "aud": "com.healinglinh.tarot",
        "iss": "https://appleid.apple.com",
    }

    def test_valid_apple_token_creates_user(self):
        """Verify a valid Apple identity_token creates a new user and returns a JWT."""
        db = _make_db()
        db.execute = AsyncMock(return_value=_scalar_result(None))  # no existing user

        created_user = _make_user(
            email="appleuser@privaterelay.appleid.com",
            auth_provider=AUTH_PROVIDER_APPLE,
            email_verified=True,
        )
        created_user.password_hash = None

        def _add_side(obj):
            obj.id = 55
            obj.email = "appleuser@privaterelay.appleid.com"
            obj.name = "Apple User"
            obj.auth_provider = AUTH_PROVIDER_APPLE
            obj.email_verified = True
            obj.is_admin = False
            obj.email_verification_code = None

        db.add.side_effect = _add_side
        app, _ = _build_app(mock_db=db)

        apple_jwks = {"keys": [{"kid": "TESTKEY", "kty": "RSA", "n": "x", "e": "AQAB"}]}

        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = apple_jwks

        mock_http = AsyncMock()
        mock_http.__aenter__ = AsyncMock(return_value=mock_http)
        mock_http.__aexit__ = AsyncMock(return_value=None)
        mock_http.get = AsyncMock(return_value=mock_response)

        with (
            patch("httpx.AsyncClient", return_value=mock_http),
            patch("jwt.get_unverified_header", return_value={"kid": "TESTKEY"}),
            patch("jwt.decode", return_value=self._APPLE_PAYLOAD),
            patch("jwt.algorithms.RSAAlgorithm.from_jwk", return_value=MagicMock()),
        ):
            resp = TestClient(app).post(
                "/auth/signin-apple",
                json={"identity_token": "fake.apple.token", "name": "Apple User"},
            )

        assert resp.status_code == 200
        body = resp.json()
        assert "access_token" in body
        assert body["email"] == "appleuser@privaterelay.appleid.com"
        assert body["auth_provider"] == AUTH_PROVIDER_APPLE

    def test_invalid_apple_token_returns_401(self):
        """A tampered or invalid Apple identity_token is rejected."""
        import jwt as pyjwt

        db = _make_db()
        app, _ = _build_app(mock_db=db)

        apple_jwks = {"keys": [{"kid": "TESTKEY", "kty": "RSA", "n": "x", "e": "AQAB"}]}
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = apple_jwks

        mock_http = AsyncMock()
        mock_http.__aenter__ = AsyncMock(return_value=mock_http)
        mock_http.__aexit__ = AsyncMock(return_value=None)
        mock_http.get = AsyncMock(return_value=mock_response)

        with (
            patch("httpx.AsyncClient", return_value=mock_http),
            patch("jwt.get_unverified_header", return_value={"kid": "TESTKEY"}),
            patch(
                "jwt.decode",
                side_effect=pyjwt.exceptions.InvalidTokenError("signature verification failed"),
            ),
            patch("jwt.algorithms.RSAAlgorithm.from_jwk", return_value=MagicMock()),
        ):
            resp = TestClient(app).post(
                "/auth/signin-apple",
                json={"identity_token": "tampered.apple.token"},
            )

        assert resp.status_code == 401


# ──────────────────────────────────────────────────────────────────────────────
# POST /auth/signin-dev
# ──────────────────────────────────────────────────────────────────────────────


class TestSignInDev:
    """POST /auth/signin-dev — only active in ENVIRONMENT=local."""

    def test_signin_dev_creates_user_in_local_env(self):
        db = _make_db()
        db.execute = AsyncMock(return_value=_scalar_result(None))  # no existing user

        def _add_side(obj):
            obj.id = 99
            obj.email = "dev@test.local"
            obj.name = "Dev User"
            obj.auth_provider = AUTH_PROVIDER_GOOGLE
            obj.email_verified = True
            obj.is_admin = False

        db.add.side_effect = _add_side
        app, _ = _build_app(mock_db=db)

        with patch("app.api.v1.auth.settings") as mock_settings:
            mock_settings.ENVIRONMENT = "local"
            resp = TestClient(app).post(
                "/auth/signin-dev",
                json={"email": "dev@test.local", "name": "Dev User"},
            )

        assert resp.status_code == 200
        body = resp.json()
        assert "access_token" in body
        assert body["email"] == "dev@test.local"
        db.add.assert_called_once()

    def test_signin_dev_returns_existing_user(self):
        db = _make_db()
        user = _make_user(email="dev@test.local", name="Dev User")
        db.execute = AsyncMock(return_value=_scalar_result(user))
        app, _ = _build_app(mock_db=db)

        with patch("app.api.v1.auth.settings") as mock_settings:
            mock_settings.ENVIRONMENT = "local"
            resp = TestClient(app).post("/auth/signin-dev", json={})

        assert resp.status_code == 200
        assert resp.json()["email"] == "dev@test.local"
        db.add.assert_not_called()

    def test_signin_dev_blocked_in_production(self):
        app, _ = _build_app()

        with patch("app.api.v1.auth.settings") as mock_settings:
            mock_settings.ENVIRONMENT = "production"
            resp = TestClient(app).post(
                "/auth/signin-dev",
                json={"email": "dev@test.local"},
            )

        assert resp.status_code == 403

    def test_signin_dev_blocked_in_staging(self):
        app, _ = _build_app()

        with patch("app.api.v1.auth.settings") as mock_settings:
            mock_settings.ENVIRONMENT = "staging"
            resp = TestClient(app).post(
                "/auth/signin-dev",
                json={"email": "dev@test.local"},
            )

        assert resp.status_code == 403
