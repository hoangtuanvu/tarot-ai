from fastapi import APIRouter, Depends, Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.models.card import Card
from app.schemas.card import CardResponse
from app.db.models import get_db

router = APIRouter()

# Card data is effectively static (78 cards per deck, edited only via DDL).
# Cache aggressively to avoid hitting the DB on every app open.
_CARDS_CACHE_CONTROL = "public, max-age=3600, stale-while-revalidate=86400"


@router.get("/{deck_id}/cards", response_model=list[CardResponse])
async def get_cards(
    deck_id: int, response: Response, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Card).where(Card.deck_id == deck_id))
    cards = result.scalars().all()
    response.headers["Cache-Control"] = _CARDS_CACHE_CONTROL
    return cards
