from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import date, timedelta
from loguru import logger
from sqlalchemy import select

from app.core.security import get_current_user_id
from app.db.models import get_db
from app.schemas.insight import DailyInsightResponse
from app.models.daily_insight import DailyInsight
from app.services.insights_service import get_or_create_daily_insight

router = APIRouter()


@router.get("/today", response_model=DailyInsightResponse)
async def get_today_insight(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Get or create today's daily insight for the current user."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")
    return await get_or_create_daily_insight(user_id, date.today(), "daily", db)


@router.get("/weekly", response_model=DailyInsightResponse)
async def get_weekly_insight(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Get or create this week's deep-dive insight (week starts Monday)."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    return await get_or_create_daily_insight(user_id, week_start, "weekly", db)


@router.patch("/{insight_id}/read", response_model=DailyInsightResponse)
async def mark_insight_read(
    insight_id: int,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Mark an insight as read."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")
    result = await db.execute(
        select(DailyInsight).where(
            DailyInsight.id == insight_id,
            DailyInsight.user_id == user_id,
        )
    )
    insight = result.scalar_one_or_none()
    if not insight:
        raise HTTPException(status_code=404, detail="Insight not found")
    insight.is_read = True
    await db.commit()
    await db.refresh(insight)
    return insight


@router.post("/generate-daily", status_code=202)
async def generate_daily(
    background_tasks: BackgroundTasks,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Trigger daily insight generation (called when user completes all 3 features)."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")

    async def _gen() -> None:
        try:
            await get_or_create_daily_insight(user_id, date.today(), "daily", db)
        except Exception as e:  # pragma: no cover
            logger.error(f"Background insight generation failed: {e}")

    background_tasks.add_task(_gen)
    return {"message": "Insight generation queued"}
