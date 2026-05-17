import asyncio

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from loguru import logger

from app.db.models import get_db
from app.models.push_token import PushNotificationToken
from app.core.security import get_current_user_id
from app.services.notification_sender import _dispatch_and_cleanup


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
    db: AsyncSession = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    """Send a test push notification to all devices registered by the authenticated user.

    Useful during development and QA to confirm the end-to-end APNs/FCM pipeline
    is working without waiting for the scheduled job.  Each device receives:
      title: "🧪 Test thông báo / Test Notification"
      body:  "Hệ thống thông báo đang hoạt động! / Push system is working!"
      data:  {"screen": "home"}
    """
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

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

    logger.info(f"Sending test push to user {user_id} ({len(rows)} device(s))")

    await asyncio.gather(
        *[
            _dispatch_and_cleanup(
                row,
                "🧪 Test thông báo / Test Notification",
                "Hệ thống thông báo đang hoạt động! / Push system is working!",
                # `type` is the primary routing key on the frontend.
                # `screen` is kept for backward-compat with older app builds.
                # / `type` là key chính để route phía frontend.
                # `screen` giữ lại cho app version cũ.
                {"type": "test", "screen": "home"},
                db,
            )
            for row in rows
        ],
        return_exceptions=True,
    )
    await db.commit()  # persist any stale-token deletions

    return {
        "message": f"Test notification sent to {len(rows)} device(s)",
        "devices": [
            {"device_id": r.device_id, "platform": r.platform} for r in rows
        ],
    }
