from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List


class GratitudeEntryCreate(BaseModel):
    emoji: str = "🙏"
    gratitude_text: str
    note: Optional[str] = None
    timestamp: Optional[datetime] = None


class GratitudeEntryUpdate(BaseModel):
    emoji: Optional[str] = None
    gratitude_text: Optional[str] = None
    note: Optional[str] = None


class GratitudeEntryResponse(BaseModel):
    id: int
    emoji: str
    gratitude_text: str
    note: Optional[str]
    timestamp: datetime

    class Config:
        from_attributes = True


class GratitudeEntriesListResponse(BaseModel):
    entries: List[GratitudeEntryResponse]
    total: int
    today_count: int
