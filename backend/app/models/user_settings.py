from sqlalchemy import Column, Integer, String, Boolean, DateTime, Date, ForeignKey
from datetime import datetime, date

from app.db.base import Base


class UserSettings(Base):
    __tablename__ = "user_settings"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True)
    notification_morning_time = Column(String(5), default="06:30", nullable=False)
    timezone = Column(String(64), default="Asia/Ho_Chi_Minh", nullable=False)
    evening_reminder_enabled = Column(Boolean, default=True, nullable=False)
    notifications_enabled = Column(Boolean, default=True, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    # Tracks the last local date a morning notification was sent to this user.
    # Used to prevent duplicate sends (e.g. on scheduler misfire replay after restart).
    morning_notified_date = Column(Date, nullable=True)

    def get_morning_hour(self) -> int:
        try:
            hour = int((self.notification_morning_time or "06:30").split(":")[0])
            return hour if 0 <= hour <= 23 else 6
        except (ValueError, IndexError):
            return 6

    def get_morning_minute(self) -> int:
        """Return the minute component of notification_morning_time (0 or 30 only).
        Rounds to the nearest scheduler tick (0 or 30) so the check aligns with
        CronTrigger(minute='0,30') that fires every half-hour.
        / Trả về phút đã cài đặt, làm tròn về 0 hoặc 30 để khớp với cron :00/:30."""
        try:
            minute = int((self.notification_morning_time or "06:30").split(":")[1])
            if not (0 <= minute <= 59):
                return 0
            # Round to nearest scheduler tick
            return 30 if minute >= 15 else 0
        except (ValueError, IndexError):
            return 0
