from sqlalchemy import Column, String, Text, Integer, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.db.base import Base
from datetime import datetime


class Reading(Base):
    __tablename__ = "readings"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, nullable=True)
    spread = Column(String, nullable=False)
    deck_id = Column(Integer, ForeignKey("decks.id"), nullable=False)
    seed = Column(Integer, nullable=True)
    question = Column(Text, nullable=True)
    reading_text = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
