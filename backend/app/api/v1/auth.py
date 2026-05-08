import secrets
from datetime import datetime, timedelta
from typing import Literal

import httpx
from fastapi import APIRouter, HTTPException, Depends, Request, Response
from passlib.context import CryptContext
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import delete as sa_delete
from loguru import logger


def _lang_from_request(request: Request) -> Literal["en", "vi"]:
    """Extract the UI language from Accept-Language header; default to 'vi'."""
    accept = request.headers.get("Accept-Language", "")
    return "en" if accept.lower().startswith("en") else "vi"


from app.db.models import get_db
from app.models.user import (
    User,
    AUTH_PROVIDER_EMAIL,
    AUTH_PROVIDER_GOOGLE,
    AUTH_PROVIDER_APPLE,
)
from app.models.user_settings import UserSettings
from app.models.user_streak import UserStreak
from app.models.user_badge import UserBadge
from app.models.reading import Reading
from app.models.reading_card import ReadingCard
from app.models.reading_share import ReadingShare
from app.models.journal import JournalEntry
from app.models.gratitude import GratitudeEntry
from app.models.feedback import Feedback
from app.models.push_token import PushNotificationToken
from app.models.daily_insight import DailyInsight
from app.models.numerology import (
    NumerologyProfile,
    DailyNumerologyReading,
    NumerologyAction,
    CompatibilityReading,
)
from app.core.security import create_access_token, get_current_user_id
from app.core.config import settings
from app.services import email_service


router = APIRouter()

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
OTP_TTL_MINUTES = 10


def _hash_password(password: str) -> str:
    return pwd_context.hash(password)


def _verify_password(plain: str, hashed: str | None) -> bool:
    if not hashed:
        return False
    try:
        return pwd_context.verify(plain, hashed)
    except Exception:
        return False


def _generate_otp() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"


def _user_payload(user: User) -> dict:
    """Shape returned to the mobile app for any successful auth event."""
    access_token = create_access_token(data={"sub": str(user.id)})
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "is_admin": user.is_admin,
        "email_verified": bool(user.email_verified),
        "auth_provider": user.auth_provider or AUTH_PROVIDER_EMAIL,
        "avatar_url": user.avatar_url,
        "access_token": access_token,
        "token_type": "bearer",
    }


# ── Email + password (mobile) ─────────────────────────────────────────────────


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    name: str | None = Field(default=None, max_length=120)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class VerifyOtpRequest(BaseModel):
    email: EmailStr
    code: str = Field(min_length=4, max_length=8)


class ResendOtpRequest(BaseModel):
    email: EmailStr


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


@router.post("/register")
async def register(
    request: Request, data: RegisterRequest, db: AsyncSession = Depends(get_db)
):
    """Create a new local account and email a 6-digit verification code.

    Tokens are withheld until the user confirms their address via
    `/auth/verify-otp`. The mobile app drives the flow with three steps:
    email → password → OTP.
    """
    email = data.email.strip().lower()

    result = await db.execute(select(User).where(User.email == email))
    existing = result.scalar_one_or_none()

    if existing and existing.email_verified:
        raise HTTPException(
            status_code=400,
            detail="An account with this email already exists. Please sign in instead.",
        )

    code = _generate_otp()
    expires = datetime.utcnow() + timedelta(minutes=OTP_TTL_MINUTES)

    if existing and not existing.email_verified:
        # Allow the user to restart registration if they never confirmed.
        existing.password_hash = _hash_password(data.password)
        if data.name:
            existing.name = data.name.strip()
        existing.auth_provider = AUTH_PROVIDER_EMAIL
        existing.email_verification_code = code
        existing.email_verification_expires = expires
        user = existing
    else:
        user = User(
            email=email,
            name=(data.name or email.split("@")[0]).strip(),
            password_hash=_hash_password(data.password),
            auth_provider=AUTH_PROVIDER_EMAIL,
            email_verified=False,
            email_verification_code=code,
            email_verification_expires=expires,
        )
        db.add(user)

    await db.commit()

    lang = _lang_from_request(request)
    try:
        await email_service.send_otp_email(user.email, code, user.name, lang=lang)
    except Exception as exc:
        logger.error(f"OTP send failed for {user.email}: {exc}")
        raise HTTPException(
            status_code=503,
            detail="We could not send your verification email. Please try again shortly.",
        ) from exc

    logger.info(f"Registered (pending verification): {user.email}")
    return {
        "email": user.email,
        "email_verification_required": True,
        "message": "Verification code sent. Please check your inbox.",
    }


@router.post("/login")
async def login(
    request: Request, data: LoginRequest, db: AsyncSession = Depends(get_db)
):
    """Authenticate a local (email/password) user and issue a JWT."""
    email = data.email.strip().lower()

    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    # Block password login on OAuth-only accounts so the user is steered
    # toward the right provider button.
    if (
        user
        and user.auth_provider in (AUTH_PROVIDER_GOOGLE, AUTH_PROVIDER_APPLE)
        and not user.password_hash
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                "This account uses social sign-in. "
                "Please continue with the same provider you used to register."
            ),
        )

    if not user or not _verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    if user.auth_provider == AUTH_PROVIDER_EMAIL and not user.email_verified:
        # Re-issue a fresh OTP so the user can complete verification.
        code = _generate_otp()
        user.email_verification_code = code
        user.email_verification_expires = datetime.utcnow() + timedelta(
            minutes=OTP_TTL_MINUTES
        )
        await db.commit()
        try:
            lang = _lang_from_request(request)
            await email_service.send_otp_email(user.email, code, user.name, lang=lang)
        except Exception:
            pass
        raise HTTPException(
            status_code=403,
            detail="email_not_verified",
        )

    logger.info(f"Email login: {user.email}")
    return _user_payload(user)


@router.post("/verify-otp")
async def verify_otp(data: VerifyOtpRequest, db: AsyncSession = Depends(get_db)):
    """Confirm an OTP code and issue a JWT for the verified account."""
    email = data.email.strip().lower()
    code = data.code.strip()

    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(status_code=404, detail="No account found for that email.")

    # Idempotent — re-verifying issues a fresh JWT instead of erroring.
    if user.email_verified:
        return _user_payload(user)

    if (
        not user.email_verification_code
        or not user.email_verification_expires
        or datetime.utcnow() > user.email_verification_expires
    ):
        raise HTTPException(
            status_code=400,
            detail="Your code has expired. Please request a new one.",
        )

    # Constant-time comparison to neutralise timing oracles.
    if not secrets.compare_digest(user.email_verification_code, code):
        raise HTTPException(status_code=400, detail="Incorrect or expired code.")

    user.email_verified = True
    user.email_verification_code = None
    user.email_verification_expires = None
    await db.commit()

    logger.info(f"OTP verified: {user.email}")
    return _user_payload(user)


@router.post("/resend-otp")
async def resend_otp(
    request: Request, data: ResendOtpRequest, db: AsyncSession = Depends(get_db)
):
    """Generate and resend a fresh verification code.

    Always returns 200 to avoid leaking which emails are registered.
    """
    email = data.email.strip().lower()

    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if user and not user.email_verified and user.auth_provider == AUTH_PROVIDER_EMAIL:
        code = _generate_otp()
        user.email_verification_code = code
        user.email_verification_expires = datetime.utcnow() + timedelta(
            minutes=OTP_TTL_MINUTES
        )
        await db.commit()
        lang = _lang_from_request(request)
        try:
            await email_service.send_otp_email(user.email, code, user.name, lang=lang)
        except Exception as exc:
            logger.error(f"Resend OTP failed for {email}: {exc}")
            raise HTTPException(
                status_code=503,
                detail="We could not send your verification email. Please try again shortly.",
            ) from exc

    return {
        "message": "If an unverified account exists for that email, a new code has been sent."
    }


@router.post("/forgot-password")
async def forgot_password(
    request: Request, data: ForgotPasswordRequest, db: AsyncSession = Depends(get_db)
):
    """Send a 6-digit OTP to the user's email so they can reset their password.

    Reuses the same email_verification_code / email_verification_expires columns
    already on the User model.  Always returns 200 to avoid email enumeration.
    """
    email = data.email.strip().lower()

    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if user and user.auth_provider == AUTH_PROVIDER_EMAIL:
        code = _generate_otp()
        user.email_verification_code = code
        user.email_verification_expires = datetime.utcnow() + timedelta(
            minutes=OTP_TTL_MINUTES
        )
        await db.commit()
        lang = _lang_from_request(request)
        try:
            await email_service.send_password_reset_email(
                user.email, code, user.name, lang=lang
            )
        except Exception as exc:
            logger.warning(f"Password reset email failed for {email}: {exc}")

    return {
        "message": "If an account exists for that email, a reset link has been sent."
    }


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    code: str = Field(min_length=4, max_length=8)
    new_password: str = Field(min_length=8, max_length=128)


@router.post("/reset-password")
async def reset_password(
    data: ResetPasswordRequest, db: AsyncSession = Depends(get_db)
):
    """Verify the OTP from /forgot-password and apply the new password.

    Uses the same email_verification_code / email_verification_expires columns.
    Returns a JWT on success so the mobile app can auto-login.
    """
    email = data.email.strip().lower()
    code = data.code.strip()

    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if not user or user.auth_provider != AUTH_PROVIDER_EMAIL:
        raise HTTPException(status_code=400, detail="Invalid or expired reset code.")

    if (
        not user.email_verification_code
        or not user.email_verification_expires
        or datetime.utcnow() > user.email_verification_expires
    ):
        raise HTTPException(
            status_code=400,
            detail="Your reset code has expired. Please request a new one.",
        )

    if not secrets.compare_digest(user.email_verification_code, code):
        raise HTTPException(status_code=400, detail="Incorrect reset code.")

    user.password_hash = _hash_password(data.new_password)
    user.email_verified = True
    user.email_verification_code = None
    user.email_verification_expires = None
    await db.commit()

    logger.info(f"Password reset successful: {user.email}")
    return _user_payload(user)


# ── Existing OAuth endpoints ──────────────────────────────────────────────────


class GoogleSignInRequest(BaseModel):
    id_token: str
    # email and name from native SDK are kept as fallbacks; the verified
    # claims from the token take precedence.
    email: str | None = None
    name: str | None = None


async def _verify_google_id_token(id_token: str) -> dict:
    """Verify a Google ID token and return its claims.

    Uses Google's tokeninfo endpoint so we don't need the google-auth library.
    Raises HTTPException on failure.

    The backend serves both web (GOOGLE_CLIENT_ID) and iOS native app
    (GOOGLE_IOS_CLIENT_ID). Google issues tokens with different `aud` values
    per platform, so we accept either.
    """
    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.get(
            "https://oauth2.googleapis.com/tokeninfo",
            params={"id_token": id_token},
        )
    if resp.status_code != 200:
        raise HTTPException(status_code=401, detail="Google token verification failed.")

    claims = resp.json()

    # Build the set of accepted audiences (web + iOS client IDs).
    allowed_audiences = {settings.GOOGLE_CLIENT_ID}
    if settings.GOOGLE_IOS_CLIENT_ID:
        allowed_audiences.add(settings.GOOGLE_IOS_CLIENT_ID)

    aud = claims.get("aud", "")
    if aud not in allowed_audiences:
        logger.warning(f"Google token audience mismatch: {aud}")
        raise HTTPException(status_code=401, detail="Google token audience mismatch.")

    email = claims.get("email")
    if not email:
        raise HTTPException(status_code=400, detail="Google token missing email claim.")

    return claims


@router.post("/signin-google")
async def signin_google(data: GoogleSignInRequest, db: AsyncSession = Depends(get_db)):
    """Handle Google OAuth sign-in.

    The mobile client passes the raw ID token issued by Google. We verify it
    server-side before creating or updating the user record.
    """
    claims = await _verify_google_id_token(data.id_token)

    # Verified claims take precedence over anything sent by the client.
    email = claims["email"].strip().lower()
    name = claims.get("name") or data.name or email.split("@")[0]
    picture = claims.get("picture")  # Google profile photo URL

    logger.info(f"Google sign-in verified for email: {email}")

    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if not user:
        user = User(
            email=email,
            name=name,
            avatar_url=picture,
            password_hash=None,
            auth_provider=AUTH_PROVIDER_GOOGLE,
            email_verified=True,
        )
        db.add(user)
        await db.commit()
    else:
        changed = False
        if not user.email_verified:
            user.email_verified = True
            changed = True
        if user.auth_provider == AUTH_PROVIDER_EMAIL:
            user.auth_provider = AUTH_PROVIDER_GOOGLE
            changed = True
        # Always refresh avatar_url from Google (URL can change)
        if picture and user.avatar_url != picture:
            user.avatar_url = picture
            changed = True
        if changed:
            await db.commit()

    return _user_payload(user)


@router.post("/signout")
async def signout(
    request: Request,
    user_id: int = Depends(get_current_user_id),
):
    """Handle user sign-out"""
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

    logger.info(f"User {user_id} signed out")

    # Client will handle clearing localStorage
    return {"message": "Signed out successfully"}


class AppleSignInRequest(BaseModel):
    identity_token: str
    email: str | None = None
    name: str | None = None


@router.post("/signin-apple")
async def signin_apple(data: AppleSignInRequest, db: AsyncSession = Depends(get_db)):
    """Handle Apple Sign-In.

    Apple provides an identity_token (JWT signed by Apple).
    We decode it to extract the user's email.
    On first sign-in Apple provides email and name; on subsequent sign-ins only identity_token.
    """
    import jwt as pyjwt
    from jwt.algorithms import RSAAlgorithm

    # Fetch Apple's public keys
    async with httpx.AsyncClient() as client:
        resp = await client.get("https://appleid.apple.com/auth/keys")
        if resp.status_code != 200:
            raise HTTPException(
                status_code=502, detail="Failed to fetch Apple public keys"
            )
        apple_keys = resp.json()

    # Decode the identity token header to find the key ID
    try:
        unverified_header = pyjwt.get_unverified_header(data.identity_token)
    except pyjwt.exceptions.DecodeError:
        raise HTTPException(status_code=400, detail="Invalid Apple identity token")

    # Find the matching Apple public key
    kid = unverified_header.get("kid")
    matching_key = None
    for key in apple_keys.get("keys", []):
        if key["kid"] == kid:
            matching_key = key
            break

    if not matching_key:
        raise HTTPException(status_code=400, detail="Apple public key not found")

    # Construct the public key and verify the token
    public_key = RSAAlgorithm.from_jwk(matching_key)

    try:
        payload = pyjwt.decode(
            data.identity_token,
            public_key,
            algorithms=["RS256"],
            audience=settings.APPLE_BUNDLE_ID,
            issuer="https://appleid.apple.com",
        )
    except pyjwt.exceptions.InvalidTokenError as e:
        logger.error(f"Apple token verification failed: {e}")
        raise HTTPException(status_code=401, detail="Invalid Apple identity token")

    # Extract email from token payload or request body
    email = payload.get("email") or data.email

    if not email:
        raise HTTPException(
            status_code=400, detail="Email not provided by Apple Sign-In"
        )

    logger.info(f"Apple sign-in for email: {email}")

    # Check if user exists
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if not user:
        user = User(
            email=email,
            name=data.name or email.split("@")[0],
            password_hash=None,
            auth_provider=AUTH_PROVIDER_APPLE,
            email_verified=True,
        )
        db.add(user)
        await db.commit()
    else:
        changed = False
        if not user.email_verified:
            user.email_verified = True
            changed = True
        if user.auth_provider == AUTH_PROVIDER_EMAIL:
            user.auth_provider = AUTH_PROVIDER_APPLE
            changed = True
        if changed:
            await db.commit()

    return _user_payload(user)


# ── Dev Sign-In (local environment only) ──────────────────────────────────────


class DevSignInRequest(BaseModel):
    email: str = "dev@test.local"
    name: str = "Dev User"


@router.post("/signin-dev")
async def signin_dev(data: DevSignInRequest, db: AsyncSession = Depends(get_db)):
    """Dev-only sign-in endpoint — bypasses OAuth entirely.

    Only active when ENVIRONMENT == 'local'. Returns 403 in staging/production
    so this endpoint is harmless when deployed.
    """
    if settings.ENVIRONMENT != "local":
        raise HTTPException(
            status_code=403, detail="Dev sign-in is disabled in this environment."
        )

    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalar_one_or_none()

    if not user:
        user = User(
            email=data.email,
            name=data.name,
            password_hash=None,
            auth_provider=AUTH_PROVIDER_GOOGLE,
            email_verified=True,
        )
        db.add(user)
        await db.commit()
    else:
        if not user.email_verified:
            user.email_verified = True
            await db.commit()

    logger.info(f"Dev sign-in for {data.email}")
    return _user_payload(user)


# ── Delete Account ─────────────────────────────────────────────────────────────


class DeleteAccountRequest(BaseModel):
    password: str | None = Field(default=None, max_length=128)


@router.delete("/delete-account", status_code=204)
async def delete_account(
    data: DeleteAccountRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> Response:
    """Permanently delete the authenticated user's account and all associated data.

    For local accounts a password confirmation is required.  OAuth accounts
    (Google / Apple) may omit the password.  The operation is irreversible.
    """
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Require password confirmation for local accounts.
    if user.auth_provider == AUTH_PROVIDER_EMAIL:
        if not data.password:
            raise HTTPException(
                status_code=400,
                detail="Password is required to delete a local account.",
            )
        if not _verify_password(data.password, user.password_hash):
            raise HTTPException(status_code=401, detail="Incorrect password.")

    # Collect all reading IDs owned by this user (needed for child-table cleanup).
    reading_rows = await db.execute(
        select(Reading.id).where(Reading.user_id == user_id)
    )
    reading_ids = [row[0] for row in reading_rows.fetchall()]

    # Collect daily_numerology_reading IDs owned by this user.
    dnr_rows = await db.execute(
        select(DailyNumerologyReading.id).where(
            DailyNumerologyReading.user_id == user_id
        )
    )
    dnr_ids = [row[0] for row in dnr_rows.fetchall()]

    # --- Delete child records first (FK constraints) ---
    if reading_ids:
        await db.execute(
            sa_delete(ReadingCard).where(ReadingCard.reading_id.in_(reading_ids))
        )
        await db.execute(
            sa_delete(ReadingShare).where(ReadingShare.reading_id.in_(reading_ids))
        )

    if dnr_ids:
        await db.execute(
            sa_delete(NumerologyAction).where(NumerologyAction.reading_id.in_(dnr_ids))
        )

    # --- Delete tables without FK constraints ---
    await db.execute(
        sa_delete(NumerologyAction).where(NumerologyAction.user_id == user_id)
    )
    await db.execute(
        sa_delete(DailyNumerologyReading).where(
            DailyNumerologyReading.user_id == user_id
        )
    )
    await db.execute(
        sa_delete(NumerologyProfile).where(NumerologyProfile.user_id == user_id)
    )
    await db.execute(
        sa_delete(CompatibilityReading).where(CompatibilityReading.user_id == user_id)
    )
    await db.execute(sa_delete(Reading).where(Reading.user_id == user_id))
    await db.execute(sa_delete(JournalEntry).where(JournalEntry.user_id == user_id))
    await db.execute(sa_delete(GratitudeEntry).where(GratitudeEntry.user_id == user_id))
    await db.execute(sa_delete(Feedback).where(Feedback.user_id == user_id))
    await db.execute(
        sa_delete(PushNotificationToken).where(PushNotificationToken.user_id == user_id)
    )

    # --- Delete tables with FK → users.id ---
    await db.execute(sa_delete(DailyInsight).where(DailyInsight.user_id == user_id))
    await db.execute(sa_delete(UserSettings).where(UserSettings.user_id == user_id))
    await db.execute(sa_delete(UserStreak).where(UserStreak.user_id == user_id))
    await db.execute(sa_delete(UserBadge).where(UserBadge.user_id == user_id))

    # --- Finally delete the user ---
    await db.execute(sa_delete(User).where(User.id == user_id))
    await db.commit()

    logger.info(f"Account permanently deleted for user_id={user_id}")
    return Response(status_code=204)
