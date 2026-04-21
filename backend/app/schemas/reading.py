from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List


class CardInfo(BaseModel):
    """Nested card information"""

    id: int
    code: str
    name: str
    keywords: Optional[List[str]] = None
    meaning_short: Optional[str] = None
    meaning_long: Optional[str] = None
    image_url: Optional[str] = None

    class Config:
        from_attributes = True


class ReadingCardResponse(BaseModel):
    """Reading card with associated card details"""

    id: int
    reading_id: int
    card_id: int
    position: str
    reversed: bool
    content: Optional[str] = None
    card: Optional[CardInfo] = None

    class Config:
        from_attributes = True


class ReadingCreate(BaseModel):
    spread: str
    deck_id: int
    seed: Optional[int] = None
    question: Optional[str] = None
    reading_text: str
    created_at: Optional[datetime] = None


class ReadingUpdate(BaseModel):
    spread: Optional[str] = None
    question: Optional[str] = None
    reading_text: Optional[str] = None
    seed: Optional[int] = None


class ReadingResponse(BaseModel):
    id: int
    user_id: Optional[int]
    spread: str
    deck_id: int
    seed: Optional[int]
    question: Optional[str]
    reading_text: str
    created_at: datetime
    cards_count: Optional[int] = None

    class Config:
        from_attributes = True


class ReadingsListResponse(BaseModel):
    entries: List[ReadingResponse]
    total: int
    today_count: int
