from sqlalchemy import Column, Integer, String, DateTime, Text, JSON
from datetime import datetime

from app.db.base import Base


class Feedback(Base):
    __tablename__ = "feedback"

    id = Column(Integer, primary_key=True, index=True)
    type = Column(String(50), nullable=False)
    message = Column(Text, nullable=False)
    email = Column(String(255), nullable=True)
    user_id = Column(Integer, nullable=True)
    context = Column(JSON, nullable=True)
    status = Column(String(50), default="new")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
