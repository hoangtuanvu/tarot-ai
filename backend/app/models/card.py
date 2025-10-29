from sqlalchemy import Column, String, Text, JSON, ForeignKey, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base
import uuid


class Card(Base):
    __tablename__ = "cards"

    id = Column(Integer, primary_key=True, autoincrement=True)
    deck_id = Column(Integer, ForeignKey("decks.id"), nullable=False)
    code = Column(String, nullable=False)
    name = Column(String, nullable=False)
    keywords = Column(JSON, nullable=True)
    meaning_short = Column(Text, nullable=True)
    meaning_long = Column(Text, nullable=True)
    image_url = Column(String, nullable=True)

    # Relationship to ReadingCard
    reading_cards = relationship("ReadingCard", back_populates="card")
