import asyncio
from typing import Literal

from fastapi import APIRouter, HTTPException, Depends, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from loguru import logger

from app.db.models import get_db
from app.models.push_token import PushNotificationToken
from app.models.user_settings import UserSettings
from app.core.security import get_current_user_id
from app.services.notification_sender import (
    _dispatch_and_cleanup,
    EVENING_TITLE_VI, EVENING_BODY_VI, EVENING_TITLE_EN, EVENING_BODY_EN,
    WEEKLY_TITLE_VI,  WEEKLY_BODY_VI,  WEEKLY_TITLE_EN,  WEEKLY_BODY_EN,
    _is_vietnamese_timezone,
)


router = APIRouter()


class RegisterTokenRequest(BaseModel):
    device_id: str
    device_token: str  # raw APNs hex token (iOS) or FCM registration token (Android)
    platform: str = "ios"


@router.post("/register")
async def register_push_token(
    data: RegisterTokenRequest,
    db: AsyncSession = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    """Register or update a native push notification token for a device."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

    logger.info(
        f"Registering push token for user {user_id}, device {data.device_id}, platform {data.platform}"
    )

    # Upsert: update token if device_id already exists for this user
    stmt = (
        pg_insert(PushNotificationToken)
        .values(
            user_id=user_id,
            device_id=data.device_id,
            device_token=data.device_token,
            platform=data.platform,
        )
        .on_conflict_do_update(
            constraint="uq_user_device",
            set_={
                "device_token": data.device_token,
                "platform": data.platform,
            },
        )
    )
    await db.execute(stmt)
    await db.commit()

    return {"message": "Push token registered successfully"}


@router.delete("/unregister")
async def unregister_push_token(
    device_id: str,
    db: AsyncSession = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    """Remove a push notification token for a device."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

    result = await db.execute(
        select(PushNotificationToken).where(
            PushNotificationToken.user_id == user_id,
            PushNotificationToken.device_id == device_id,
        )
    )
    token = result.scalar_one_or_none()
    if token:
        await db.delete(token)
        await db.commit()

    return {"message": "Push token unregistered"}


@router.post("/test-push")
async def send_test_push_notification(
    notification_type: Literal["test", "morning_insight", "evening_reminder", "weekly_insight"] = Query(
        default="test",
        description=(
            "Which notification type to simulate. Drives both the payload `type` field used by "
            "the mobile deep-link router and the bilingual copy (VI/EN chosen by user timezone).\n"
            "  test             – generic sanity check\n"
            "  morning_insight  – simulates scheduled morning card\n"
            "  evening_reminder – simulates evening reflection reminder\n"
            "  weekly_insight   – simulates weekly summary\n"
            "/ Loại thông báo cần giả lập. Ảnh hưởng tới trường `type` trong payload (dùng để "
            "route deep link phía mobile) và nội dung song ngữ VI/EN theo múi giờ người dùng."
        ),
    ),
    db: AsyncSession = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    """Send a test push notification to all devices registered by the authenticated user.

    Unlike the scheduled jobs this endpoint sends immediately, bypassing the
    morning-guard dedup check, so you can trigger any notification type at any
    time during QA without resetting DB state.

    Pass ``?notification_type=morning_insight`` (or ``evening_reminder`` /
    ``weekly_insight``) to exercise the exact same deep-link payload the
    scheduler would send — this lets you confirm the full flow end-to-end:
    delivery ✓, deep-link tap ✓, bilingual copy ✓.

    / Gửi thông báo test đến tất cả thiết bị của người dùng đang đăng nhập.
    Không kiểm tra morning-guard, nên có thể dùng bất kỳ lúc nào mà không cần
    reset DB.  Truyền ``?notification_type=morning_insight`` (hoặc loại khác)
    để kiểm tra toàn bộ flow: gửi ✓, tap deep link ✓, nội dung song ngữ ✓.
    """
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

    # Fetch user's timezone for bilingual copy selection.
    # / Lấy múi giờ người dùng để chọn nội dung VI/EN.
    settings_result = await db.execute(
        select(UserSettings).where(UserSettings.user_id == user_id)
    )
    user_settings = settings_result.scalar_one_or_none()
    tz = getattr(user_settings, "timezone", None) if user_settings else None
    is_vi = _is_vietnamese_timezone(tz)

    # Build title / body / payload for the requested type.
    # / Xây dựng title / body / payload theo loại thông báo.
    if notification_type == "morning_insight":
        title = "🌅 Lá bài hôm nay của bạn" if is_vi else "🌅 Your card for today"
        body  = (
            "Hãy mở app để xem thông điệp cho ngày hôm nay 🌸" if is_vi
            else "Open the app to see today's message 🌸"
        )
        data  = {"type": "morning_insight", "screen": "insights"}
    elif notification_type == "evening_reminder":
        title = EVENING_TITLE_VI if is_vi else EVENING_TITLE_EN
        body  = EVENING_BODY_VI  if is_vi else EVENING_BODY_EN
        data  = {"type": "evening_reminder", "screen": "reflect"}
    elif notification_type == "weekly_insight":
        title = WEEKLY_TITLE_VI if is_vi else WEEKLY_TITLE_EN
        body  = WEEKLY_BODY_VI  if is_vi else WEEKLY_BODY_EN
        data  = {"type": "weekly_insight", "screen": "insights"}
    else:
        # Default "test" — generic sanity check
        title = "🧪 Test thông báo / Test Notification"
        body  = "Hệ thống thông báo đang hoạt động! / Push system is working!"
        data  = {"type": "test", "screen": "home"}

    result = await db.execute(
        select(PushNotificationToken).where(
            PushNotificationToken.user_id == user_id
        )
    )
    rows = result.scalars().all()

    if not rows:
        raise HTTPException(
            status_code=404,
            detail="No push tokens registered for this account. Open the app and grant notification permission first.",
        )

    logger.info(
        f"Sending test push (type={notification_type!r}, vi={is_vi}) to user {user_id} ({len(rows)} device(s))"
    )

    await asyncio.gather(
        *[
            _dispatch_and_cleanup(row, title, body, data, db)
            for row in rows
        ],
        return_exceptions=True,
    )
    await db.commit()  # persist any stale-token deletions

    return {
        "message": f"Test notification ({notification_type}) sent to {len(rows)} device(s)",
        "notification_type": notification_type,
        "language": "vi" if is_vi else "en",
        "title": title,
        "body": body,
        "devices": [
            {"device_id": r.device_id, "platform": r.platform} for r in rows
        ],
    }


@router.post("/reset-morning-guard")
async def reset_morning_guard(
    db: AsyncSession = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    """Clear the morning-notification dedup guard for the authenticated user.

    The scheduler uses ``morning_notified_date`` to prevent sending the morning
    card more than once per day.  Call this endpoint to reset the guard so the
    *next scheduler tick* will deliver the notification naturally — useful for
    QA-testing the full scheduler → APNs → deep-link flow without waiting until
    tomorrow.

    This does NOT send a notification immediately; use ``POST /test-push`` for
    that.

    / Xoá guard chống trùng lặp thông báo sáng cho người dùng đang đăng nhập.
    Lần chạy tiếp theo của scheduler sẽ gửi lại như bình thường — dùng để QA
    toàn bộ flow scheduler → APNs → deep link mà không cần đợi sang ngày mới.
    Endpoint này KHÔNG gửi thông báo ngay; dùng ``POST /test-push`` để gửi ngay.
    """
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

    result = await db.execute(
        select(UserSettings).where(UserSettings.user_id == user_id)
    )
    user_settings = result.scalar_one_or_none()
    if not user_settings:
        raise HTTPException(status_code=404, detail="UserSettings not found")

    user_settings.morning_notified_date = None
    previous_date = user_settings.morning_notified_date  # already None now — capture before commit
    await db.commit()

    return {
        "message": "Morning guard cleared. The next scheduler run will deliver the morning notification.",
    }

