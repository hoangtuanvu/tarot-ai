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

    # Daily journey progress (3-step: feel → heal → reflect).
    # Resets automatically when journey_date differs from today.
    journey_date = Column(Date, nullable=True)
    journey_feel_done = Column(Boolean, default=False, nullable=False, server_default="false")
    journey_heal_done = Column(Boolean, default=False, nullable=False, server_default="false")
    journey_reflect_done = Column(Boolean, default=False, nullable=False, server_default="false")

    def get_morning_hour(self) -> int:
        try:
            hour = int((self.notification_morning_time or "06:30").split(":")[0])
            return hour if 0 <= hour <= 23 else 6
        except (ValueError, IndexError):
            return 6

    def get_morning_minute(self) -> int:
        """Return the exact minute component (0–59) of notification_morning_time.
        Scheduler now fires every minute so no rounding is needed.
        / Trả về đúng phút đã cài đặt (0–59). Scheduler chạy mỗi phút nên không cần làm tròn."""
        try:
            minute = int((self.notification_morning_time or "06:30").split(":")[1])
            return minute if 0 <= minute <= 59 else 0
        except (ValueError, IndexError):
            return 0
