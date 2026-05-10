from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.models.deck import Deck
from app.schemas.deck import DeckResponse
from app.db.models import get_db

router = APIRouter()


@router.get("/", response_model=list[DeckResponse])
async def get_decks(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Deck))
    decks = result.scalars().all()
    return decks
