from pydantic import BaseModel
from datetime import datetime, date
from typing import Optional, List
from app.models.user_badge import BadgeType  # import for label lookup


BADGE_LABELS = {
    BadgeType.streak_7: {"vi": "7 ngày liên tiếp 🔥", "en": "7 Days Streak 🔥"},
    BadgeType.streak_30: {"vi": "30 ngày kiên định 🌟", "en": "30 Days Consistent 🌟"},
    BadgeType.streak_100: {"vi": "100 ngày truyền cảm hứng 💫", "en": "100 Days Inspiring 💫"},
    BadgeType.all_complete_first: {"vi": "Hoàn thành đầu tiên ✨", "en": "First Completion ✨"},
    BadgeType.all_complete_7: {"vi": "7 ngày trọn vẹn 🌙", "en": "7 Complete Days 🌙"},
    BadgeType.all_complete_30: {"vi": "30 ngày chữa lành 🌸", "en": "30 Healing Days 🌸"},
}


class BadgeResponse(BaseModel):
    badge_type: str
    earned_at: datetime
    label_vi: str
    label_en: str

    class Config:
        from_attributes = True

    @classmethod
    def from_model(cls, badge) -> "BadgeResponse":
        badge_type_enum = BadgeType(badge.badge_type)
        labels = BADGE_LABELS.get(badge_type_enum, {"vi": badge.badge_type, "en": badge.badge_type})
        return cls(
            badge_type=badge.badge_type,
            earned_at=badge.earned_at,
            label_vi=labels["vi"],
            label_en=labels["en"],
        )


class StreakResponse(BaseModel):
    current_streak: int
    longest_streak: int
    last_activity_date: Optional[date]
    badges: List[BadgeResponse]


class StreakPingResponse(BaseModel):
    current_streak: int
    longest_streak: int
    last_activity_date: Optional[date]
    badges: List[BadgeResponse]
    newly_earned_badges: List[BadgeResponse]
