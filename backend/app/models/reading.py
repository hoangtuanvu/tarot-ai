from datetime import datetime

from sqlalchemy import Column, String, Text, Integer, DateTime, ForeignKey
from app.db.base import Base


class Reading(Base):
    __tablename__ = "readings"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, nullable=True)
    parent_reading_id = Column(Integer, ForeignKey("readings.id"), nullable=True)
    clarification_question = Column(String, nullable=True)  # NEW
    round_number = Column(Integer, default=0)  # 0=original, 1+=clarification

    spread = Column(String, nullable=False)
    deck_id = Column(Integer, ForeignKey("decks.id"), nullable=False)
    seed = Column(Integer, nullable=True)
    question = Column(Text, nullable=True)
    reading_text = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
