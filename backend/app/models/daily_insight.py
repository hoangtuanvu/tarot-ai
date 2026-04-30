from sqlalchemy import Column, Integer, String, Text, DateTime, Date, Boolean, JSON, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime

from app.db.base import Base


class DailyInsight(Base):
    __tablename__ = "daily_insights"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    date = Column(Date, nullable=False)
    insight_type = Column(String, nullable=False, default="daily")
    content_vi = Column(Text, nullable=True)
    content_en = Column(Text, nullable=True)
    action_suggestions_vi = Column(JSON, nullable=True)
    action_suggestions_en = Column(JSON, nullable=True)
    source_data = Column(JSON, nullable=True)
    card_of_day_id = Column(Integer, ForeignKey("cards.id"), nullable=True)
    card_of_day_reversed = Column(Boolean, default=False, nullable=False)
    morning_prompt_vi = Column(Text, nullable=True)
    morning_prompt_en = Column(Text, nullable=True)
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Eagerly load the card so DailyInsightResponse can serialize it
    card_of_day = relationship("Card", foreign_keys=[card_of_day_id], lazy="selectin")

    __table_args__ = (
        UniqueConstraint("user_id", "date", "insight_type", name="uq_user_date_type"),
    )
