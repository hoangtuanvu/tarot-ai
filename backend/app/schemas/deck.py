from pydantic import BaseModel
from uuid import UUID


class DeckBase(BaseModel):
    slug: str
    name: str
    description: str | None = None
    deck_metadata: dict | None = None


class DeckCreate(DeckBase):
    pass


class DeckResponse(DeckBase):
    id: UUID

    class Config:
        from_attributes = True
