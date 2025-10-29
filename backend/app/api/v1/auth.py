from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from loguru import logger

from app.schemas.user import UserCreate, UserResponse
from app.db.models import get_db
from app.models.user import User
from app.core.security import create_access_token, get_current_user_id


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
