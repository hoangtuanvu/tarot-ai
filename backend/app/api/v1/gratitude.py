from fastapi import APIRouter, HTTPException, Query, Depends, Request
from datetime import datetime, timedelta, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from typing import Optional
from loguru import logger

from app.schemas.gratitude import (
    GratitudeEntryCreate,
    GratitudeEntryUpdate,
    GratitudeEntryResponse,
    GratitudeEntriesListResponse,
)
from app.models.gratitude import GratitudeEntry
from app.db.models import get_db
from app.core.security import get_current_user_id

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
            timestamp=entry_timestamp,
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
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
):
    """Get gratitude entries for the last N days"""
    logger.info(f"Fetching gratitude entries for last {days} days, user_id: {user_id}")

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

        query = query.order_by(GratitudeEntry.timestamp.desc())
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
