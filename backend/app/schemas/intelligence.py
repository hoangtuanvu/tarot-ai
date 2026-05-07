"""Pydantic schemas for the /intelligence endpoints."""
from datetime import date
from typing import Optional, List
from pydantic import BaseModel


class GreetingContext(BaseModel):
    personal_day_number: Optional[int] = None
    personal_day_insight_vi: Optional[str] = None
    personal_day_insight_en: Optional[str] = None


class CardOfDayContext(BaseModel):
    name: str
    image_url: Optional[str] = None
    keywords: Optional[List[str]] = None


class DailyContextResponse(BaseModel):
    greeting_context: GreetingContext
    card_of_day: Optional[CardOfDayContext] = None
    today_energy_message_vi: Optional[str] = None
    today_energy_message_en: Optional[str] = None
    last_emotion_today: Optional[str] = None
    streak_current: int = 0
    recommended_next_step: str  # 'feel' | 'heal' | 'reflect' | 'all_done'


class TopEmotion(BaseModel):
    emotion: str
    count: int


class WeeklySynthesisResponse(BaseModel):
    week_start: date
    week_end: date
    top_emotions: List[TopEmotion]
    content_vi: str
    content_en: str
    action_suggestions_vi: List[str]
    action_suggestions_en: List[str]


class PatternsResponse(BaseModel):
    emotion_trend: List[TopEmotion]
    peak_activity_hour: Optional[int] = None
    most_used_spread: Optional[str] = None
    total_readings_30d: int = 0
    total_journals_30d: int = 0
    consistency_score: float = 0.0
    # AI-generated narrative fields (None when no data or LLM unavailable)
    narrative_vi: Optional[str] = None
    narrative_en: Optional[str] = None
    key_insights_vi: List[str] = []
    key_insights_en: List[str] = []
    is_new_user: bool = False
