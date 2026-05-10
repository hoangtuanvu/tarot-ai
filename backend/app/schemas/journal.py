from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class JournalEntryCreate(BaseModel):
    emoji: str
    emotion_label: str
    note: Optional[str] = None
    timestamp: Optional[datetime] = None


class JournalEntryUpdate(BaseModel):
    emoji: Optional[str] = None
    emotion_label: Optional[str] = None
    note: Optional[str] = None


class JournalEntryResponse(BaseModel):
    id: int
    user_id: Optional[int]
    emoji: str
    emotion_label: str
    note: Optional[str]
    timestamp: datetime

    class Config:
        from_attributes = True


class JournalEntriesListResponse(BaseModel):
    entries: List[JournalEntryResponse]
    total: int
    today_count: int
