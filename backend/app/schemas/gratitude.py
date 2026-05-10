from pydantic import BaseModel
from datetime import datetime, date
from typing import Optional, List


class GratitudeEntryCreate(BaseModel):
    emoji: str = "🌸"
    gratitude_text: str
    note: Optional[str] = None
    mood_tag: Optional[str] = None
    timestamp: Optional[datetime] = None


class GratitudeEntryUpdate(BaseModel):
    emoji: Optional[str] = None
    gratitude_text: Optional[str] = None
    note: Optional[str] = None
    mood_tag: Optional[str] = None


class GratitudeEntryResponse(BaseModel):
    id: int
    emoji: str
    gratitude_text: str
    note: Optional[str]
    mood_tag: Optional[str]
    timestamp: datetime

    class Config:
        from_attributes = True


class GratitudeEntriesListResponse(BaseModel):
    entries: List[GratitudeEntryResponse]
    total: int
    today_count: int


class GratitudeStreakResponse(BaseModel):
    current_streak: int
    longest_streak: int
    total_entries: int
    week_days: List[bool]  # 7 items: Mon(0)–Sun(6) of current ISO week


class GratitudePromptsResponse(BaseModel):
    prompts: List[str]
