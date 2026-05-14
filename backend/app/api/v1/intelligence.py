"""Intelligence router — cross-feature synthesis endpoints."""
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user_id
from app.core.user_time import get_user_today, get_user_tz_name
from app.db.models import get_db
from app.schemas.intelligence import DailyContextResponse, WeeklySynthesisResponse, PatternsResponse
from app.services.intelligence_service import IntelligenceService

router = APIRouter()


@router.get("/daily-context", response_model=DailyContextResponse)
async def get_daily_context(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    today: date = Depends(get_user_today),
    tz_name: str | None = Depends(get_user_tz_name),
):
    """Return synthesized daily context: energy message, card of day, recommended next step."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")
    service = IntelligenceService(db)
    return await service.get_daily_context(user_id, today, tz_name=tz_name)


@router.get("/weekly-synthesis", response_model=WeeklySynthesisResponse)
async def get_weekly_synthesis(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    today: date = Depends(get_user_today),
):
    """Return AI-generated weekly pattern analysis."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")
    week_start = today - timedelta(days=today.weekday())
    service = IntelligenceService(db)
    return await service.get_weekly_synthesis(user_id, week_start)


@router.get("/patterns", response_model=PatternsResponse)
async def get_patterns(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    today: date = Depends(get_user_today),
):
    """Return 30-day usage patterns: emotion trends, peak hour, consistency score."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")
    service = IntelligenceService(db)
    return await service.get_patterns(user_id, today)
