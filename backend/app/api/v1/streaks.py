from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user_id
from app.db.models import get_db
from app.schemas.streak import BadgeResponse, StreakPingResponse, StreakResponse
from app.services.streak_service import (
    check_and_award_badges,
    get_user_streak,
    update_user_streak,
)

router = APIRouter()


@router.get("/", response_model=StreakResponse)
async def get_streak(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Return current streak and all earned badges for the authenticated user."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")
    streak, badges = await get_user_streak(user_id, db)
    return StreakResponse(
        current_streak=streak.current_streak,
        longest_streak=streak.longest_streak,
        last_activity_date=streak.last_activity_date,
        badges=[BadgeResponse.from_model(b) for b in badges],
    )


@router.post("/ping", response_model=StreakPingResponse)
async def ping_streak(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Record today's activity and return updated streak + any newly earned badges."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")
    streak = await update_user_streak(user_id, db)
    newly_earned = await check_and_award_badges(user_id, db)
    _, all_badges = await get_user_streak(user_id, db)
    return StreakPingResponse(
        current_streak=streak.current_streak,
        longest_streak=streak.longest_streak,
        last_activity_date=streak.last_activity_date,
        badges=[BadgeResponse.from_model(b) for b in all_badges],
        newly_earned_badges=[BadgeResponse.from_model(b) for b in newly_earned],
    )
