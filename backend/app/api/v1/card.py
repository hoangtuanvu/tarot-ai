from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.models.card import Card
from app.schemas.card import CardResponse
from app.db.models import get_db

router = APIRouter()


@router.get("/{deck_id}/cards", response_model=list[CardResponse])
async def get_cards(deck_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Card).where(Card.deck_id == deck_id))
    cards = result.scalars().all()
    return cards
