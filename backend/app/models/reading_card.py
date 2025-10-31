from sqlalchemy import Column, String, Boolean, ForeignKey, Integer
from sqlalchemy.orm import relationship

from app.db.base import Base


class ReadingCard(Base):
    __tablename__ = "reading_cards"

    id = Column(Integer, primary_key=True, autoincrement=True)
    reading_id = Column(Integer, ForeignKey("readings.id"), nullable=False)
    card_id = Column(Integer, ForeignKey("cards.id"), nullable=False)
    position = Column(String, nullable=False)
    reversed = Column(Boolean, nullable=False)
    content = Column(String, nullable=True)

    # Relationship to Card
    card = relationship("Card")
