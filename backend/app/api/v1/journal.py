from fastapi import APIRouter, HTTPException, Query, Depends, Request
from datetime import datetime, timedelta, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from typing import Optional
from loguru import logger

from app.schemas.journal import (
    JournalEntryCreate,
    JournalEntryUpdate,
    JournalEntryResponse,
    JournalEntriesListResponse,
)
from app.models.journal import JournalEntry
from app.db.models import get_db
from app.core.security import get_current_user_id

router = APIRouter()


def normalize_timestamp(dt: Optional[datetime]) -> datetime:
    """Convert timezone-aware datetime to naive UTC"""
    if dt is None:
        return datetime.utcnow()

    # If timezone-aware, convert to UTC and strip timezone info
    if dt.tzinfo is not None:
        return dt.astimezone(timezone.utc).replace(tzinfo=None)

    # Already naive, assume it's UTC
    return dt


@router.post(
    "/entries",
    response_model=JournalEntryResponse,
)
async def create_journal_entry(
    entry: JournalEntryCreate,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
):
    """Create a new journal entry"""
    logger.info(f"Creating journal entry: {entry.model_dump_json()}")

    try:
        entry_timestamp = normalize_timestamp(entry.timestamp)

        db_entry = JournalEntry(
            user_id=user_id,
            emoji=entry.emoji,
            emotion_label=entry.emotion_label,
            note=entry.note,
            timestamp=entry_timestamp,
        )
        db.add(db_entry)
        await db.commit()
        await db.refresh(db_entry)
        return db_entry
    except Exception as e:
        await db.rollback()
        logger.error(f"Error creating journal entry: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/entries", response_model=JournalEntriesListResponse)
async def get_journal_entries(
    days: int = Query(7, ge=1, le=90, description="Number of days to fetch"),
    emotion: Optional[str] = Query(None, description="Filter by emotion label"),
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
    """Get journal entries for the last N days (paginated)."""
    logger.info(
        f"Fetching journal entries for last {days} days, emotion: {emotion}, "
        f"user_id: {user_id}, limit: {limit}, offset: {offset}"
    )

    if not user_id:
        raise HTTPException(
            status_code=401, detail="Authentication required to fetch entries"
        )

    try:
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=days)

        query = select(JournalEntry).filter(
            and_(
                JournalEntry.user_id == user_id,
                JournalEntry.timestamp >= start_date,
                JournalEntry.timestamp <= end_date,
            )
        )

        if emotion:
            query = query.filter(JournalEntry.emotion_label == emotion)

        query = query.order_by(JournalEntry.timestamp.desc()).limit(limit).offset(offset)
        result = await db.execute(query)
        entries = result.scalars().all()

        # Count today's entries
        today_start = datetime.utcnow().replace(
            hour=0, minute=0, second=0, microsecond=0
        )
        today_query = select(func.count(JournalEntry.id)).filter(
            and_(JournalEntry.user_id == user_id, JournalEntry.timestamp >= today_start)
        )
        today_result = await db.execute(today_query)
        today_count = today_result.scalar() or 0

        return {"entries": entries, "total": len(entries), "today_count": today_count}
    except Exception as e:
        logger.error(f"Error fetching journal entries: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/entries/{entry_id}", response_model=JournalEntryResponse)
async def get_journal_entry(entry_id: int, db: AsyncSession = Depends(get_db)):
    """Get a specific journal entry"""
    logger.info(f"Fetching journal entry with ID: {entry_id}")

    try:
        query = select(JournalEntry).filter(JournalEntry.id == entry_id)
        result = await db.execute(query)
        entry = result.scalar_one_or_none()

        if not entry:
            raise HTTPException(status_code=404, detail="Entry not found")
        return entry
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching journal entry {entry_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/entries/{entry_id}", response_model=JournalEntryResponse)
async def update_journal_entry(
    entry_id: int, entry_update: JournalEntryUpdate, db: AsyncSession = Depends(get_db)
):
    """Update a journal entry"""
    logger.info(f"Updating journal entry with ID: {entry_id}")

    try:
        query = select(JournalEntry).filter(JournalEntry.id == entry_id)
        result = await db.execute(query)
        db_entry = result.scalar_one_or_none()

        if not db_entry:
            raise HTTPException(status_code=404, detail="Entry not found")

        if entry_update.emoji:
            db_entry.emoji = entry_update.emoji
        if entry_update.emotion_label:
            db_entry.emotion_label = entry_update.emotion_label
        if entry_update.note is not None:
            db_entry.note = entry_update.note

        await db.commit()
        await db.refresh(db_entry)
        return db_entry
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger.error(f"Error updating journal entry {entry_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/entries/{entry_id}")
async def delete_journal_entry(entry_id: int, db: AsyncSession = Depends(get_db)):
    """Delete a journal entry"""
    logger.info(f"Deleting journal entry with ID: {entry_id}")

    try:
        query = select(JournalEntry).filter(JournalEntry.id == entry_id)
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
        logger.error(f"Error deleting journal entry {entry_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stats/today")
async def get_today_stats(db: AsyncSession = Depends(get_db)):
    """Get today's emotion statistics"""
    logger.info("Fetching today's emotion statistics")

    try:
        today_start = datetime.utcnow().replace(
            hour=0, minute=0, second=0, microsecond=0
        )
        today_end = today_start + timedelta(days=1)

        query = select(JournalEntry).filter(
            JournalEntry.timestamp >= today_start, JournalEntry.timestamp < today_end
        )
        result = await db.execute(query)
        entries = result.scalars().all()

        emotion_stats = {}
        for entry in entries:
            label = entry.emotion_label
            emotion_stats[label] = emotion_stats.get(label, 0) + 1

        return {
            "date": today_start.date(),
            "total_entries": len(entries),
            "emotions": emotion_stats,
        }
    except Exception as e:
        logger.error(f"Error fetching today's stats: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
