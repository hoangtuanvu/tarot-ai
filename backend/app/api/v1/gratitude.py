from fastapi import APIRouter, HTTPException, Query, Depends, Request
from datetime import datetime, timedelta, timezone, date
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from typing import Optional
from loguru import logger

import random
from app.schemas.gratitude import (
    GratitudeEntryCreate,
    GratitudeEntryUpdate,
    GratitudeEntryResponse,
    GratitudeEntriesListResponse,
    GratitudeStreakResponse,
    GratitudePromptsResponse,
)
from app.models.gratitude import GratitudeEntry
from app.db.models import get_db
from app.core.security import get_current_user_id
from app.core.user_time import get_user_today

router = APIRouter()


def normalize_timestamp(dt: Optional[datetime]) -> datetime:
    """Convert timezone-aware datetime to naive UTC"""
    if dt is None:
        return datetime.utcnow()

    if dt.tzinfo is not None:
        return dt.astimezone(timezone.utc).replace(tzinfo=None)

    return dt


@router.post(
    "/entries",
    response_model=GratitudeEntryResponse,
)
async def create_gratitude_entry(
    entry: GratitudeEntryCreate,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
    today: date = Depends(get_user_today),
):
    """Create a new gratitude entry"""
    logger.info(f"Creating gratitude entry: {entry.model_dump_json()}")

    try:
        entry_timestamp = normalize_timestamp(entry.timestamp)

        db_entry = GratitudeEntry(
            user_id=user_id,
            emoji=entry.emoji,
            gratitude_text=entry.gratitude_text,
            note=entry.note,
            mood_tag=entry.mood_tag,
            timestamp=entry_timestamp,
            # Bucket by the caller's local date so "today's gratitude" resets
            # at the user's local midnight rather than the server's UTC midnight.
            date=today,
        )
        db.add(db_entry)
        await db.commit()
        await db.refresh(db_entry)
        return db_entry
    except Exception as e:
        await db.rollback()
        logger.error(f"Error creating gratitude entry: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/entries", response_model=GratitudeEntriesListResponse)
async def get_gratitude_entries(
    days: int = Query(7, ge=1, le=90, description="Number of days to fetch"),
    limit: int = Query(
        200,
        ge=1,
        le=500,
        description="Maximum number of entries to return (default 200)",
    ),
    offset: int = Query(
        0, ge=0, description="Number of entries to skip for pagination"
    ),
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
):
    """Get gratitude entries for the last N days (paginated)."""
    logger.info(
        f"Fetching gratitude entries for last {days} days, "
        f"user_id: {user_id}, limit: {limit}, offset: {offset}"
    )

    if not user_id:
        raise HTTPException(
            status_code=401, detail="Authentication required to fetch entries"
        )

    try:
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=days)

        query = select(GratitudeEntry).filter(
            and_(
                GratitudeEntry.user_id == user_id,
                GratitudeEntry.timestamp >= start_date,
                GratitudeEntry.timestamp <= end_date,
            )
        )

        query = query.order_by(GratitudeEntry.timestamp.desc()).limit(limit).offset(offset)
        result = await db.execute(query)
        entries = result.scalars().all()

        # Count today's entries
        today_start = datetime.utcnow().replace(
            hour=0, minute=0, second=0, microsecond=0
        )
        today_query = select(func.count(GratitudeEntry.id)).filter(
            and_(
                GratitudeEntry.user_id == user_id,
                GratitudeEntry.timestamp >= today_start,
            )
        )
        today_result = await db.execute(today_query)
        today_count = today_result.scalar() or 0

        return {"entries": entries, "total": len(entries), "today_count": today_count}
    except Exception as e:
        logger.error(f"Error fetching gratitude entries: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/entries/{entry_id}", response_model=GratitudeEntryResponse)
async def get_gratitude_entry(entry_id: int, db: AsyncSession = Depends(get_db)):
    """Get a specific gratitude entry"""
    logger.info(f"Fetching gratitude entry with ID: {entry_id}")

    try:
        query = select(GratitudeEntry).filter(GratitudeEntry.id == entry_id)
        result = await db.execute(query)
        entry = result.scalar_one_or_none()

        if not entry:
            raise HTTPException(status_code=404, detail="Entry not found")
        return entry
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching gratitude entry {entry_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/entries/{entry_id}", response_model=GratitudeEntryResponse)
async def update_gratitude_entry(
    entry_id: int,
    entry_update: GratitudeEntryUpdate,
    db: AsyncSession = Depends(get_db),
):
    """Update a gratitude entry"""
    logger.info(f"Updating gratitude entry with ID: {entry_id}")

    try:
        query = select(GratitudeEntry).filter(GratitudeEntry.id == entry_id)
        result = await db.execute(query)
        db_entry = result.scalar_one_or_none()

        if not db_entry:
            raise HTTPException(status_code=404, detail="Entry not found")

        if entry_update.emoji:
            db_entry.emoji = entry_update.emoji
        if entry_update.gratitude_text:
            db_entry.gratitude_text = entry_update.gratitude_text
        if entry_update.note is not None:
            db_entry.note = entry_update.note

        await db.commit()
        await db.refresh(db_entry)
        return db_entry
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger.error(f"Error updating gratitude entry {entry_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/entries/{entry_id}")
async def delete_gratitude_entry(entry_id: int, db: AsyncSession = Depends(get_db)):
    """Delete a gratitude entry"""
    logger.info(f"Deleting gratitude entry with ID: {entry_id}")

    try:
        query = select(GratitudeEntry).filter(GratitudeEntry.id == entry_id)
        result = await db.execute(query)
        db_entry = result.scalar_one_or_none()

        if not db_entry:
            raise HTTPException(status_code=404, detail="Entry not found")

        await db.delete(db_entry)
        await db.commit()
        return {"message": "Entry deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger.error(f"Error deleting gratitude entry {entry_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stats/today")
async def get_today_gratitude_stats(
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
):
    """Get today's gratitude statistics"""
    logger.info(f"Fetching today's gratitude statistics for user: {user_id}")

    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")

    try:
        today_start = datetime.utcnow().replace(
            hour=0, minute=0, second=0, microsecond=0
        )
        today_end = today_start + timedelta(days=1)

        query = select(func.count(GratitudeEntry.id)).filter(
            and_(
                GratitudeEntry.user_id == user_id,
                GratitudeEntry.timestamp >= today_start,
                GratitudeEntry.timestamp < today_end,
            )
        )
        result = await db.execute(query)
        today_count = result.scalar() or 0

        return {
            "date": today_start.date(),
            "total_entries": today_count,
        }
    except Exception as e:
        logger.error(f"Error fetching today's gratitude stats: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# ── Streak ────────────────────────────────────────────────────────────────────

def _compute_streaks(dates: list[date]) -> tuple[int, int]:
    """Return (current_streak, longest_streak) from a list of calendar dates."""
    if not dates:
        return 0, 0

    date_set: set[date] = set(dates)
    today = date.today()

    # current streak — start from today; if today has no entry, start from yesterday
    current = 0
    check = today
    if check not in date_set:
        check = today - timedelta(days=1)
    while check in date_set:
        current += 1
        check -= timedelta(days=1)

    # longest streak
    sorted_dates = sorted(date_set)
    longest = 0
    run = 0
    for i, d in enumerate(sorted_dates):
        if i == 0 or d - sorted_dates[i - 1] == timedelta(days=1):
            run += 1
        else:
            run = 1
        longest = max(longest, run)

    return current, longest


@router.get("/streak", response_model=GratitudeStreakResponse)
async def get_gratitude_streak(
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
):
    """Return current streak, longest streak, total entries, and week day coverage."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")

    try:
        # Fetch all distinct calendar dates with at least one entry
        result = await db.execute(
            select(GratitudeEntry.timestamp).filter(GratitudeEntry.user_id == user_id)
        )
        timestamps = result.scalars().all()

        entry_dates = [ts.date() if isinstance(ts, datetime) else ts for ts in timestamps]
        current, longest = _compute_streaks(entry_dates)
        total = len(timestamps)

        # Current ISO week Mon–Sun pip row
        today = date.today()
        monday = today - timedelta(days=today.weekday())  # Monday of current week
        date_set: set[date] = set(entry_dates)
        week_days = [monday + timedelta(days=i) in date_set for i in range(7)]

        return GratitudeStreakResponse(
            current_streak=current,
            longest_streak=longest,
            total_entries=total,
            week_days=week_days,
        )
    except Exception as e:
        logger.error(f"Error computing gratitude streak: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# ── Prompts ───────────────────────────────────────────────────────────────────

PROMPTS_EN = [
    "What small moment today brought you comfort?",
    "Who showed up for you recently?",
    "What are you learning to appreciate about yourself?",
    "Name one thing that made you smile today.",
    "What challenge taught you something this week?",
    "Which person in your life are you most grateful for right now?",
    "What part of your daily routine do you appreciate?",
    "What did your body do for you today?",
    "What beauty did you notice — in nature, in people, in moments?",
    "What door opened recently that you didn't expect?",
    "What are you grateful for in this very moment?",
    "What simple pleasure did you enjoy today?",
    "What strength in yourself can you celebrate?",
    "Who helped you in a small way recently?",
    "What has your home or space offered you today?",
    "What learning or insight shifted something for you?",
    "What love — any kind — are you receiving right now?",
    "What are you grateful will happen tomorrow?",
]

PROMPTS_VI = [
    "Khoảnh khắc nhỏ nào hôm nay mang lại sự thoải mái cho bạn?",
    "Ai đã xuất hiện và hỗ trợ bạn gần đây?",
    "Bạn đang học cách trân trọng điều gì ở chính mình?",
    "Điều gì đã khiến bạn mỉm cười hôm nay?",
    "Thử thách nào tuần này đã dạy bạn điều gì đó?",
    "Người nào trong cuộc sống bạn đang biết ơn nhất lúc này?",
    "Thói quen hàng ngày nào bạn trân trọng?",
    "Cơ thể bạn đã làm gì cho bạn hôm nay?",
    "Vẻ đẹp nào bạn nhận ra — trong thiên nhiên, con người, khoảnh khắc?",
    "Cánh cửa nào đã mở ra mà bạn không ngờ tới?",
    "Bạn biết ơn điều gì ngay lúc này?",
    "Bạn đã thưởng thức niềm vui đơn giản nào hôm nay?",
    "Điểm mạnh nào ở bản thân bạn có thể ăn mừng?",
    "Ai đó đã giúp bạn theo một cách nhỏ gần đây?",
    "Ngôi nhà hay không gian của bạn đã mang lại gì cho bạn hôm nay?",
    "Điều học hỏi hay góc nhìn nào đã thay đổi điều gì đó trong bạn?",
    "Bạn đang nhận được tình yêu thương — dưới bất kỳ hình thức nào — từ đâu?",
    "Bạn biết ơn điều gì sẽ xảy ra vào ngày mai?",
]


@router.get("/prompts", response_model=GratitudePromptsResponse)
async def get_gratitude_prompts(language: str = Query("en", description="Language code: 'en' or 'vi'")):
    """Return 3 random gratitude writing prompts in the requested language."""
    pool = PROMPTS_VI if language.startswith("vi") else PROMPTS_EN
    selected = random.sample(pool, min(3, len(pool)))
    return GratitudePromptsResponse(prompts=selected)

