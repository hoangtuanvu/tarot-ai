from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.security import get_current_user_id
from app.db.models import get_db
from app.models.user_settings import UserSettings
from app.schemas.user_settings import UserSettingsResponse, UserSettingsUpdate

router = APIRouter()


async def _get_or_create_settings(user_id: int, db: AsyncSession) -> UserSettings:
    result = await db.execute(select(UserSettings).where(UserSettings.user_id == user_id))
    settings = result.scalar_one_or_none()
    if settings is None:
        settings = UserSettings(user_id=user_id)
        db.add(settings)
        await db.commit()
        await db.refresh(settings)
    return settings


@router.get("/", response_model=UserSettingsResponse)
async def get_settings(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Return settings for the authenticated user (creates defaults if absent)."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")
    return await _get_or_create_settings(user_id, db)


@router.patch("/", response_model=UserSettingsResponse)
async def update_settings(
    payload: UserSettingsUpdate,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Partially update settings for the authenticated user."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")
    settings = await _get_or_create_settings(user_id, db)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(settings, field, value)
    await db.commit()
    await db.refresh(settings)
    return settings
