from sqlalchemy import Column, Integer, String, Date, DateTime, Text, ForeignKey, JSON
from datetime import datetime

from app.db.base import Base


class NumerologyProfile(Base):
    __tablename__ = "numerology_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True)
    full_name = Column(String(255), nullable=False)
    birth_date = Column(Date, nullable=False)
    life_path_number = Column(Integer, nullable=False)
    destiny_number = Column(Integer, nullable=False)
    soul_number = Column(Integer, nullable=False)
    personality_number = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class DailyNumerologyReading(Base):
    __tablename__ = "daily_numerology_readings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True)
    reading_date = Column(Date, nullable=False)
    personal_day_number = Column(Integer, nullable=False)
    personal_month_number = Column(Integer, nullable=False)
    personal_year_number = Column(Integer, nullable=False)

    day_insight = Column(Text)
    day_journal_prompt = Column(Text)
    day_tarot_question = Column(Text)
    day_primary_action = Column(String(50))

    month_insight = Column(Text)
    month_tarot_suggestion = Column(Text)
    month_journal_prompts = Column(JSON)

    year_insight = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)


class NumerologyAction(Base):
    __tablename__ = "numerology_actions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True)
    reading_id = Column(
        Integer, ForeignKey("daily_numerology_readings.id", ondelete="CASCADE")
    )
    action_type = Column(String(50), nullable=False)
    action_context = Column(String(50), nullable=False)
    performed_at = Column(DateTime, default=datetime.utcnow)
