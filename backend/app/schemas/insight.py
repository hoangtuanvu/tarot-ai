from pydantic import BaseModel
from datetime import datetime, date
from typing import Optional, List


class CardBasic(BaseModel):
    id: int
    name: str
    image_url: Optional[str]
    keywords: Optional[list]

    class Config:
        from_attributes = True


class DailyInsightResponse(BaseModel):
    id: int
    user_id: int
    date: date
    insight_type: str  # NOTE: column is named insight_type (not type)
    content_vi: Optional[str]
    content_en: Optional[str]
    action_suggestions_vi: Optional[List[str]]
    action_suggestions_en: Optional[List[str]]
    source_data: Optional[dict]
    card_of_day_id: Optional[int]
    card_of_day_reversed: bool
    morning_prompt_vi: Optional[str]
    morning_prompt_en: Optional[str]
    is_read: bool
    created_at: datetime
    card_of_day: Optional[CardBasic] = None  # populated separately

    class Config:
        from_attributes = True
