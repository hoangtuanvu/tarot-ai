from enum import Enum

from sqlalchemy import Column, Integer, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy import Enum as SAEnum
from datetime import datetime

from app.db.base import Base


class BadgeType(str, Enum):
    streak_7 = "streak_7"
    streak_30 = "streak_30"
    streak_100 = "streak_100"
    all_complete_first = "all_complete_first"
    all_complete_7 = "all_complete_7"
    all_complete_30 = "all_complete_30"


class UserBadge(Base):
    __tablename__ = "user_badges"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    badge_type = Column(SAEnum(BadgeType, values_callable=lambda e: [x.value for x in e], name="badgetype"), nullable=False)
    earned_at = Column(DateTime, default=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint("user_id", "badge_type", name="uq_user_badge"),
    )
