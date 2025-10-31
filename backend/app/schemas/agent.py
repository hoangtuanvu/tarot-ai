from pydantic import BaseModel, Field, field_validator
from typing import List, Optional


class QuestionRequest(BaseModel):
    question: str
    deck_id: int  # which deck to draw from
    spread_id: Optional[str] = (
        None  # new field: 'three-card', 'five-card', 'single-card', etc.
    )
    spread_object: Optional[dict] = None  # NEW: allow full spread object

    @field_validator("spread_id", mode="before")
    @classmethod
    def coerce_spread_id_to_str(cls, v):
        if v is not None:
            return str(v)
        return v


class CardPreview(BaseModel):
    id: str  # session-scoped card id
    title: str  # Past/Present/Future
    position: str  # position in the spread
    deck_card_id: int  # id from cards table
    image_url: Optional[str] = None
    face_down: bool = True


class CardsResponse(BaseModel):
    session_id: str
    cards: List[CardPreview]


class CardDetail(BaseModel):
    id: str
    title: str
    deck_card_id: int
    image_url: Optional[str] = None
    content: str
    position: Optional[str] = None


class RecommendationResponse(BaseModel):
    session_id: str
    recommendations: List[str]
    cautions: List[str] = []
    energy_alignment: str = ""


class SuggestedSpread(BaseModel):
    id: str
    name: str
    description: str
    positions: List[str]
    reason: str  # Why this spread fits the question
    card_count: int


class SuggestSpreadsRequest(BaseModel):
    question: str


class SuggestSpreadsResponse(BaseModel):
    spreads: List[SuggestedSpread]
