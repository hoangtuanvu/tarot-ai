from fastapi import APIRouter, Depends, Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.models.deck import Deck
from app.schemas.deck import DeckResponse
from app.db.models import get_db

router = APIRouter()

# Decks change rarely; let clients (web/mobile) cache for 1 hour
# while still allowing server-side updates to propagate eventually.
_DECKS_CACHE_CONTROL = "public, max-age=3600, stale-while-revalidate=86400"


@router.get("/", response_model=list[DeckResponse])
async def get_decks(response: Response, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Deck))
    decks = result.scalars().all()
    response.headers["Cache-Control"] = _DECKS_CACHE_CONTROL
    return decks
