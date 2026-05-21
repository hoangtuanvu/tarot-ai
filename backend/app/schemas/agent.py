from pydantic import BaseModel, field_validator
from typing import List, Optional
from datetime import datetime


class QuestionRequest(BaseModel):
    question: str
    deck_id: int
    spread_id: Optional[str] = None
    spread_object: Optional[dict] = None
    lang: Optional[str] = None

    @field_validator("spread_id", mode="before")
    @classmethod
    def coerce_spread_id_to_str(cls, v):
        if v is not None:
            return str(v)
        return v


class CardPreview(BaseModel):
    id: str
    title: str
    position: str
    deck_card_id: int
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
    reading_id: Optional[int] = None


class SuggestedSpread(BaseModel):
    id: str
    name: str
    description: str
    positions: List[str]
    reason: str
    card_count: int


class SuggestSpreadsRequest(BaseModel):
    question: str
    lang: Optional[str] = None


class SuggestSpreadsResponse(BaseModel):
    spreads: List[SuggestedSpread]


class SuggestClarifyQuestionsRequest(BaseModel):
    original_question: str
    original_reading_text: str
    clarification_round: int = 0


class SuggestClarifyQuestionsResponse(BaseModel):
    questions: List[str]


class SuggestClarifySpreadsRequest(BaseModel):
    original_question: str
    clarification_question: str
    current_synthesis: Optional[dict] = None


class SuggestClarifySpreadsResponse(BaseModel):
    spreads: List


class ClarificationThreadItem(BaseModel):
    reading_id: int
    round_number: int
    question: str
    clarification_question: Optional[str]
    spread_name: str
    spread_id: str
    created_at: datetime
    synthesis: Optional[dict] = None


class ClarificationThreadResponse(BaseModel):
    original_reading_id: int
    thread: List[ClarificationThreadItem]
    clarifications_count: int


class ClarificationSynthesisRequest(BaseModel):
    parent_reading_id: int
    clarification_reading_id: int
    include_parent_context: bool = True


class ClarificationSynthesisResponse(BaseModel):
    mini_message: str
    key_actions: List[str]
    next_steps: str


class SuggestedQuestionsResponse(BaseModel):
    """Three personalized tarot question suggestions for the landing screen."""
    questions: List[str]
    is_personalized: bool = False  # False when falling back to generic questions
