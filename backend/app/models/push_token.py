from datetime import datetime

from sqlalchemy import Column, String, DateTime, Integer, UniqueConstraint
from app.db.base import Base


class PushNotificationToken(Base):
    __tablename__ = "push_notification_tokens"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, nullable=False, index=True)
    device_id = Column(String(255), nullable=False)
    # Native device token: raw APNs hex token (iOS) or FCM registration token (Android)
    device_token = Column(String(512), nullable=False)
    platform = Column(String(10), nullable=False, default="ios")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint("user_id", "device_id", name="uq_user_device"),
    )
