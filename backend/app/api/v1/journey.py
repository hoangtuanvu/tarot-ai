"""Daily journey progress API.

Tracks the 3-step daily journey (feel → heal → reflect) per user, synced to
the database so progress is consistent across mobile and web sessions.

Endpoints
---------
GET  /api/v1/journey/today       – Return today's progress for the current user.
POST /api/v1/journey/complete/{step} – Mark one step complete for today.
"""
from __future__ import annotations

from datetime import date
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user_id
from app.core.user_time import get_user_today
from app.db.models import get_db
from app.models.user_settings import UserSettings

router = APIRouter()

JourneyStep = Literal["feel", "heal", "reflect"]


class JourneyProgressResponse(BaseModel):
    date: date
    feel: bool
    heal: bool
    reflect: bool
    all_done: bool


# ── helpers ──────────────────────────────────────────────────────────────────


async def _get_or_create_settings(
    user_id: int, db: AsyncSession
) -> UserSettings:
    """Return the UserSettings row for user_id, creating it if absent."""
    result = await db.execute(
        select(UserSettings).where(UserSettings.user_id == user_id)
    )
    settings = result.scalar_one_or_none()
    if settings is None:
        settings = UserSettings(user_id=user_id)
        db.add(settings)
        await db.flush()
    return settings


def _reset_journey_if_stale(settings: UserSettings, today: date) -> None:
    """Reset journey flags when the stored date differs from today."""
    if settings.journey_date != today:
        settings.journey_date = today
        settings.journey_feel_done = False
        settings.journey_heal_done = False
        settings.journey_reflect_done = False


# ── endpoints ─────────────────────────────────────────────────────────────────


@router.get("/today", response_model=JourneyProgressResponse)
async def get_today_journey(
    user_id: Optional[int] = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    today: date = Depends(get_user_today),
):
    """Return today's 3-step journey progress for the authenticated user.

    Automatically resets the three booleans when the calendar date changes.
    / Trả về trạng thái 3 bước hành trình hôm nay. Tự động reset khi sang ngày mới.
    """
    if user_id is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")

    settings = await _get_or_create_settings(user_id, db)
    _reset_journey_if_stale(settings, today)
    await db.commit()

    feel = bool(settings.journey_feel_done)
    heal = bool(settings.journey_heal_done)
    reflect = bool(settings.journey_reflect_done)
    return JourneyProgressResponse(
        date=settings.journey_date or today,
        feel=feel,
        heal=heal,
        reflect=reflect,
        all_done=feel and heal and reflect,
    )


@router.post("/complete/{step}", response_model=JourneyProgressResponse)
async def complete_journey_step(
    step: JourneyStep,
    user_id: Optional[int] = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    today: date = Depends(get_user_today),
):
    """Mark one journey step as complete for today.

    Idempotent — calling it again for an already-completed step is a no-op.
    / Đánh dấu một bước hoàn thành. Gọi nhiều lần cùng bước thì không thay đổi gì thêm.
    """
    if user_id is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")

    settings = await _get_or_create_settings(user_id, db)
    _reset_journey_if_stale(settings, today)

    if step == "feel":
        settings.journey_feel_done = True
    elif step == "heal":
        settings.journey_heal_done = True
    elif step == "reflect":
        settings.journey_reflect_done = True

    await db.commit()

    feel = bool(settings.journey_feel_done)
    heal = bool(settings.journey_heal_done)
    reflect = bool(settings.journey_reflect_done)
    return JourneyProgressResponse(
        date=settings.journey_date or today,
        feel=feel,
        heal=heal,
        reflect=reflect,
        all_done=feel and heal and reflect,
    )
