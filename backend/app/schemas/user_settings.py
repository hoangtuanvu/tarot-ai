from pydantic import BaseModel, field_validator
from datetime import datetime
from typing import Optional
import re


class UserSettingsResponse(BaseModel):
    id: int
    user_id: int
    notification_morning_time: str
    timezone: str
    evening_reminder_enabled: bool
    notifications_enabled: bool
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


class UserSettingsUpdate(BaseModel):
    notification_morning_time: Optional[str] = None
    timezone: Optional[str] = None
    evening_reminder_enabled: Optional[bool] = None
    notifications_enabled: Optional[bool] = None

    @field_validator("notification_morning_time")
    @classmethod
    def validate_time_format(cls, v):
        if v is None:
            return v
        if not re.match(r"^\d{2}:\d{2}$", v):
            raise ValueError("Time must be in HH:MM format (e.g. '08:00')")
        hour, minute = int(v[:2]), int(v[3:])
        if not (0 <= hour <= 23 and 0 <= minute <= 59):
            raise ValueError("Invalid time: hour must be 0-23, minute must be 0-59")
        return v

    @field_validator("timezone")
    @classmethod
    def validate_timezone(cls, v):
        if v is None:
            return v
        try:
            import zoneinfo
            zoneinfo.ZoneInfo(v)
        except Exception:
            raise ValueError(f"Invalid IANA timezone: {v}")
        return v
