from fastapi import APIRouter, HTTPException, Query, Depends
from datetime import datetime, timedelta, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, delete, update
from sqlalchemy.orm import joinedload
from typing import Optional
from loguru import logger

from app.schemas.reading import (
    ReadingCreate,
    ReadingUpdate,
    ReadingResponse,
    ReadingsListResponse,
    ReadingCardResponse,
)
from app.models.reading import Reading
from app.models.reading_card import ReadingCard
from app.models.reading_share import ReadingShare
from app.schemas.reading_share import ShareLinkResponse, SharedReadingResponse
from app.db.models import get_db
from app.core.security import get_current_user_id
from app.core.config import settings
from app.api.v1.agent import _normalize_card_image_url
from app.utils.language_detection import detect_language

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
    response_model=ReadingResponse,
)
async def create_reading(
    entry: ReadingCreate,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
):
    """Create a new tarot reading"""
    logger.info(f"Creating reading: {entry.model_dump_json()}")

    try:
        entry_timestamp = normalize_timestamp(entry.created_at)

        db_entry = Reading(
            user_id=user_id,
            spread=entry.spread,
            deck_id=entry.deck_id,
            seed=entry.seed,
            question=entry.question,
            reading_text=entry.reading_text,
            created_at=entry_timestamp,
        )
        db.add(db_entry)
        await db.commit()
        await db.refresh(db_entry)
        return db_entry
    except Exception as e:
        await db.rollback()
        logger.error(f"Error creating reading: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/entries", response_model=ReadingsListResponse)
async def get_readings(
    days: int = Query(7, ge=1, le=90, description="Number of days to fetch"),
    spread: Optional[str] = Query(None, description="Filter by spread type"),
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
    """Get tarot readings for the last N days (paginated)."""
    logger.info(
        f"Fetching readings for last {days} days, spread: {spread}, "
        f"user_id: {user_id}, limit: {limit}, offset: {offset}"
    )

    if not user_id:
        raise HTTPException(
            status_code=401, detail="Authentication required to fetch entries"
        )

    try:
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=days)

        query = select(Reading).filter(
            and_(
                Reading.user_id == user_id,
                Reading.created_at >= start_date,
                Reading.created_at <= end_date,
            )
        )

        if spread:
            query = query.filter(Reading.spread == spread)

        query = query.order_by(Reading.created_at.desc()).limit(limit).offset(offset)
        result = await db.execute(query)
        entries = result.scalars().all()

        # Batch-query card counts for all readings
        reading_ids = [r.id for r in entries]
        if reading_ids:
            count_q = (
                select(ReadingCard.reading_id, func.count(ReadingCard.id).label("cnt"))
                .where(ReadingCard.reading_id.in_(reading_ids))
                .group_by(ReadingCard.reading_id)
            )
            count_result = await db.execute(count_q)
            card_counts = {row.reading_id: row.cnt for row in count_result}
        else:
            card_counts = {}

        # Build response dicts with cards_count included
        entry_dicts = [
            {
                "id": r.id,
                "user_id": r.user_id,
                "spread": r.spread,
                "deck_id": r.deck_id,
                "seed": r.seed,
                "question": r.question,
                "reading_text": r.reading_text,
                "created_at": r.created_at,
                "cards_count": card_counts.get(r.id),
            }
            for r in entries
        ]

        # Count today's readings
        today_start = datetime.utcnow().replace(
            hour=0, minute=0, second=0, microsecond=0
        )
        today_query = select(func.count(Reading.id)).filter(
            and_(Reading.user_id == user_id, Reading.created_at >= today_start)
        )
        today_result = await db.execute(today_query)
        today_count = today_result.scalar() or 0

        return {
            "entries": entry_dicts,
            "total": len(entries),
            "today_count": today_count,
        }
    except Exception as e:
        logger.error(f"Error fetching readings: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/entries/{entry_id}", response_model=ReadingResponse)
async def get_reading(entry_id: int, db: AsyncSession = Depends(get_db)):
    """Get a specific reading"""
    logger.info(f"Fetching reading with ID: {entry_id}")

    try:
        query = select(Reading).filter(Reading.id == entry_id)
        result = await db.execute(query)
        entry = result.scalar_one_or_none()

        if not entry:
            raise HTTPException(status_code=404, detail="Reading not found")
        return entry
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching reading {entry_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/entries/{entry_id}", response_model=ReadingResponse)
async def update_reading(
    entry_id: int, entry_update: ReadingUpdate, db: AsyncSession = Depends(get_db)
):
    """Update a reading"""
    logger.info(f"Updating reading with ID: {entry_id}")

    try:
        query = select(Reading).filter(Reading.id == entry_id)
        result = await db.execute(query)
        db_entry = result.scalar_one_or_none()

        if not db_entry:
            raise HTTPException(status_code=404, detail="Reading not found")

        if entry_update.spread:
            db_entry.spread = entry_update.spread
        if entry_update.question is not None:
            db_entry.question = entry_update.question
        if entry_update.reading_text:
            db_entry.reading_text = entry_update.reading_text
        if entry_update.seed is not None:
            db_entry.seed = entry_update.seed

        await db.commit()
        await db.refresh(db_entry)
        return db_entry
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger.error(f"Error updating reading {entry_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/entries/{entry_id}")
async def delete_reading(entry_id: int, db: AsyncSession = Depends(get_db)):
    """Delete a reading"""
    logger.info(f"Deleting reading with ID: {entry_id}")

    try:
        query = select(Reading).filter(Reading.id == entry_id)
        result = await db.execute(query)
        db_entry = result.scalar_one_or_none()

        if not db_entry:
            raise HTTPException(status_code=404, detail="Reading not found")

        # Delete associated cards first (FK: reading_cards.reading_id → readings.id)
        await db.execute(delete(ReadingCard).where(ReadingCard.reading_id == entry_id))

        # Orphan any clarification-round child readings to avoid self-ref FK violation
        await db.execute(
            update(Reading)
            .where(Reading.parent_reading_id == entry_id)
            .values(parent_reading_id=None)
        )

        await db.delete(db_entry)
        await db.commit()
        return {"message": "Reading deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger.error(f"Error deleting reading {entry_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stats/today")
async def get_today_stats(
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
):
    """Get today's reading statistics"""
    logger.info(f"Fetching today's reading statistics for user: {user_id}")

    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")

    try:
        today_start = datetime.utcnow().replace(
            hour=0, minute=0, second=0, microsecond=0
        )
        today_end = today_start + timedelta(days=1)

        query = select(func.count(Reading.id)).filter(
            and_(
                Reading.user_id == user_id,
                Reading.created_at >= today_start,
                Reading.created_at < today_end,
            )
        )
        result = await db.execute(query)
        today_count = result.scalar() or 0

        # Group by spread type
        spread_query = (
            select(Reading.spread, func.count(Reading.id))
            .filter(
                and_(
                    Reading.user_id == user_id,
                    Reading.created_at >= today_start,
                    Reading.created_at < today_end,
                )
            )
            .group_by(Reading.spread)
        )

        spread_result = await db.execute(spread_query)
        spread_stats = dict(spread_result.all())

        return {
            "date": today_start.date(),
            "total_readings": today_count,
            "by_spread": spread_stats,
        }
    except Exception as e:
        logger.error(f"Error fetching today's reading stats: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{reading_id}/cards", response_model=list[ReadingCardResponse])
async def get_reading_cards(
    reading_id: int,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
):
    """Get all cards for a specific reading with full card details"""
    logger.info(f"Fetching cards for reading {reading_id}, user_id: {user_id}")

    try:
        # Fetch all reading cards with card details
        query = (
            select(ReadingCard)
            .where(ReadingCard.reading_id == reading_id)
            .options(joinedload(ReadingCard.card))
            .order_by(ReadingCard.id)
        )

        result = await db.execute(query)
        reading_cards = result.unique().scalars().all()

        if not reading_cards:
            logger.warning(f"No cards found for reading {reading_id}")
            return []

        # Verify reading exists
        reading_query = select(Reading).where(Reading.id == reading_id)
        reading_result = await db.execute(reading_query)
        reading = reading_result.scalar_one_or_none()

        if not reading:
            raise HTTPException(status_code=404, detail="Reading not found")

        # If user_id is provided, verify ownership
        if user_id and reading.user_id != user_id:
            raise HTTPException(
                status_code=403, detail="Not authorized to view this reading"
            )

        return reading_cards

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching reading cards for {reading_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{reading_id}/cards/{card_position}", response_model=ReadingCardResponse)
async def get_reading_card_by_position(
    reading_id: int,
    card_position: str,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
):
    """Get a specific card from a reading by position"""
    logger.info(f"Fetching card at position {card_position} from reading {reading_id}")

    try:
        # Verify reading exists and user owns it
        reading_query = select(Reading).where(Reading.id == reading_id)
        reading_result = await db.execute(reading_query)
        reading = reading_result.scalar_one_or_none()

        if not reading:
            raise HTTPException(status_code=404, detail="Reading not found")

        if user_id and reading.user_id != user_id:
            raise HTTPException(
                status_code=403, detail="Not authorized to view this reading"
            )

        # Fetch the specific card by position with card details
        query = (
            select(ReadingCard)
            .where(
                and_(
                    ReadingCard.reading_id == reading_id,
                    ReadingCard.position == card_position,
                )
            )
            .options(joinedload(ReadingCard.card))
        )

        result = await db.execute(query)
        reading_card = result.unique().scalar_one_or_none()

        if not reading_card:
            raise HTTPException(
                status_code=404,
                detail=f"Card at position '{card_position}' not found in reading",
            )

        return reading_card

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching card at position {card_position}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{reading_id}/summary")
async def get_reading_summary(
    reading_id: int,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
):
    """Get a complete reading summary with all cards and metadata"""
    logger.info(f"Fetching complete reading summary for {reading_id}")

    try:
        # Fetch reading
        reading_query = select(Reading).where(Reading.id == reading_id)
        reading_result = await db.execute(reading_query)
        reading = reading_result.scalar_one_or_none()

        if not reading:
            raise HTTPException(status_code=404, detail="Reading not found")

        if user_id and reading.user_id != user_id:
            raise HTTPException(
                status_code=403, detail="Not authorized to view this reading"
            )

        # Fetch all cards with card details
        cards_query = (
            select(ReadingCard)
            .where(ReadingCard.reading_id == reading_id)
            .options(joinedload(ReadingCard.card))
            .order_by(ReadingCard.id)
        )

        cards_result = await db.execute(cards_query)
        reading_cards = cards_result.unique().scalars().all()

        # Format response
        return {
            "id": reading.id,
            "question": reading.question,
            "spread": reading.spread,
            "deck_id": reading.deck_id,
            "seed": reading.seed,
            "reading_text": reading.reading_text,
            "created_at": reading.created_at,
            "cards_count": len(reading_cards),
            "cards": [
                {
                    "id": card.id,
                    "reading_id": card.reading_id,
                    "card_id": card.card_id,
                    "position": card.position,
                    "reversed": card.reversed,
                    "content": card.content,
                    "card": (
                        {
                            "id": card.card.id,
                            "code": card.card.code,
                            "name": card.card.name,
                            "keywords": card.card.keywords,
                            "meaning_short": card.card.meaning_short,
                            "meaning_long": card.card.meaning_long,
                            "image_url": _normalize_card_image_url(card.card.image_url),
                        }
                        if card.card
                        else None
                    ),
                }
                for card in reading_cards
            ],
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching reading summary {reading_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{reading_id}/share", response_model=ShareLinkResponse)
async def create_share_link(
    reading_id: int,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
):
    """Create a shareable link for a tarot reading"""
    logger.info(f"Creating share link for reading {reading_id}, user_id: {user_id}")

    try:
        # Verify reading exists and user owns it
        reading_query = select(Reading).where(and_(Reading.id == reading_id))
        reading_result = await db.execute(reading_query)
        reading = reading_result.scalar_one_or_none()

        if not reading:
            raise HTTPException(status_code=404, detail="Reading not found")

        # Generate unique token
        share_token = ReadingShare.generate_token()
        expires_at = ReadingShare.get_expiry_date(days=365)

        # Create share record
        share = ReadingShare(
            reading_id=reading_id,
            share_token=share_token,
            created_at=datetime.utcnow(),
            expires_at=expires_at,
        )

        db.add(share)
        await db.commit()
        await db.refresh(share)

        logger.info(f"Share link created successfully: {share_token}")

        return ShareLinkResponse(
            share_token=share_token,
            share_url=f"{settings.FRONTEND_URL}/app/tarot/share/{share_token}",
            expires_at=expires_at,
        )
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger.error(f"Error creating share link for reading {reading_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/share/{share_token}", response_model=SharedReadingResponse)
async def get_shared_reading(
    share_token: str,
    db: AsyncSession = Depends(get_db),
):
    """Get a shared reading by token (public, no auth required)"""
    logger.info(f"Fetching shared reading with token: {share_token[:8]}...")

    try:
        # Find valid share link
        share_query = select(ReadingShare).where(
            and_(
                ReadingShare.share_token == share_token,
                ReadingShare.expires_at > datetime.utcnow(),
            )
        )
        share_result = await db.execute(share_query)
        share = share_result.scalar_one_or_none()

        if not share:
            raise HTTPException(
                status_code=404, detail="Share link expired or not found"
            )

        # Fetch reading with cards
        reading_query = select(Reading).where(Reading.id == share.reading_id)
        reading_result = await db.execute(reading_query)
        reading = reading_result.scalar_one_or_none()

        if not reading:
            raise HTTPException(status_code=404, detail="Reading not found")

        # Fetch all cards with card details
        cards_query = (
            select(ReadingCard)
            .where(ReadingCard.reading_id == reading.id)
            .options(joinedload(ReadingCard.card))
            .order_by(ReadingCard.id)
        )

        cards_result = await db.execute(cards_query)
        reading_cards = cards_result.unique().scalars().all()

        # Format cards
        formatted_cards = []
        for card in reading_cards:
            card_data = {
                "position": card.position,
                "name": card.card.name if card.card else "Unknown",
                "meaning": card.content,
                "reversed": card.reversed,
                "image_url": (
                    f"{settings.FRONTEND_URL}/{card.card.image_url}"
                    if card.card and card.card.image_url
                    else None
                ),
            }
            formatted_cards.append(card_data)
            logger.debug(
                f"Card {card.position}: {card.card.name if card.card else 'No card'}, image_url: {card_data['image_url']}"
            )

        # Increment view count
        share.view_count = (share.view_count or 0) + 1
        await db.commit()

        # Detect reading language from question text (fallback: vi)
        try:
            reading_language = detect_language(reading.question or "")
        except Exception:
            reading_language = "vi"

        logger.info(
            f"Shared reading retrieved: {reading.id}, views: {share.view_count}, "
            f"cards: {len(formatted_cards)}, language: {reading_language}"
        )

        return SharedReadingResponse(
            id=reading.id,
            question=reading.question or "No question",
            spread=reading.spread,
            created_at=reading.created_at,
            reading_text=reading.reading_text or "",
            cards=formatted_cards,
            is_shared=True,
            language=reading_language,
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching shared reading: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
