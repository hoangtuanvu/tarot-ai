from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from datetime import datetime

from app.db.base import Base


class UserSettings(Base):
    __tablename__ = "user_settings"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True)
    notification_morning_time = Column(String(5), default="08:00", nullable=False)
    timezone = Column(String(64), default="Asia/Ho_Chi_Minh", nullable=False)
    evening_reminder_enabled = Column(Boolean, default=True, nullable=False)
    notifications_enabled = Column(Boolean, default=True, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def get_morning_hour(self) -> int:
        try:
            hour = int((self.notification_morning_time or "08:00").split(":")[0])
            return hour if 0 <= hour <= 23 else 8
        except (ValueError, IndexError):
            return 8
