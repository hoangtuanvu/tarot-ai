from pydantic import BaseModel


class DeckBase(BaseModel):
    slug: str
    name: str
    description: str | None = None
    deck_metadata: dict | None = None


class DeckCreate(DeckBase):
    pass


class DeckResponse(DeckBase):
    id: int

    class Config:
        from_attributes = True
