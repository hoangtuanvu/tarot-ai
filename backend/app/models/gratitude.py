from sqlalchemy import Column, Integer, String, DateTime, Date
from datetime import datetime, date

from app.db.base import Base


class GratitudeEntry(Base):
    __tablename__ = "gratitude_entries"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True)
    emoji = Column(String, default="🌸")
    gratitude_text = Column(String, nullable=False)
    note = Column(String, nullable=True)
    mood_tag = Column(String, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    date = Column(Date, default=date.today)
