from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from loguru import logger

from app.db.models import get_db
from app.models.user import User
from app.core.security import create_access_token, get_current_user_id
from app.core.config import settings


router = APIRouter()


class GoogleSignInRequest(BaseModel):
    email: str
    name: str


@router.post("/signin-google")
async def signin_google(data: GoogleSignInRequest, db: AsyncSession = Depends(get_db)):
    """Handle Google OAuth sign-in"""
    email = data.email
    name = data.name

    logger.info(f"Google sign-in attempt for email: {email}, name: {name}")

    # Check if user exists
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if not user:
        # Create new user
        user = User(
            email=email,
            name=name,
            password_hash="google_oauth",  # Mark as OAuth user
        )
        db.add(user)
        await db.commit()

    # Generate JWT token
    access_token = create_access_token(data={"sub": str(user.id)})

    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "is_admin": user.is_admin,
        "access_token": access_token,
        "token_type": "bearer",
    }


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
    import httpx
    from jwt.algorithms import RSAAlgorithm

    # Fetch Apple's public keys
    async with httpx.AsyncClient() as client:
        resp = await client.get("https://appleid.apple.com/auth/keys")
        if resp.status_code != 200:
            raise HTTPException(status_code=502, detail="Failed to fetch Apple public keys")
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
        raise HTTPException(status_code=400, detail="Email not provided by Apple Sign-In")

    logger.info(f"Apple sign-in for email: {email}")

    # Check if user exists
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if not user:
        user = User(
            email=email,
            name=data.name or email.split("@")[0],
            password_hash="apple_oauth",
        )
        db.add(user)
        await db.commit()

    access_token = create_access_token(data={"sub": str(user.id)})

    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "is_admin": user.is_admin,
        "access_token": access_token,
        "token_type": "bearer",
    }
