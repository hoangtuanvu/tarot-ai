from pydantic import BaseModel


class CardBase(BaseModel):
    code: str
    name: str
    keywords: list[str] | None = None
    meaning_short: str | None = None
    meaning_long: str | None = None
    image_url: str | None = None


class CardCreate(CardBase):
    deck_id: int


class CardResponse(CardBase):
    id: int
    deck_id: int

    class Config:
        from_attributes = True
