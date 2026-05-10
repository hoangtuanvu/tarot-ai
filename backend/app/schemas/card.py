from pydantic import BaseModel
from uuid import UUID


class CardBase(BaseModel):
    code: str
    name: str
    keywords: list[str] | None = None
    meaning_short: str | None = None
    meaning_long: str | None = None
    image_url: str | None = None


class CardCreate(CardBase):
    deck_id: UUID


class CardResponse(CardBase):
    id: UUID
    deck_id: UUID

    class Config:
        from_attributes = True
