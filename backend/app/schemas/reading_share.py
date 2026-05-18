from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List


class CardInfo(BaseModel):
    position: str
    name: str
    meaning: str
    reversed: bool
    image_url: Optional[str] = None


class ShareLinkResponse(BaseModel):
    share_token: str
    share_url: str
    expires_at: datetime
    message: str = "Share link created successfully"


class SharedReadingResponse(BaseModel):
    id: int
    question: str
    spread: str
    created_at: datetime
    reading_text: str
    cards: List[CardInfo] = []
    is_shared: bool = True
    language: str = "vi"

    class Config:
        from_attributes = True
