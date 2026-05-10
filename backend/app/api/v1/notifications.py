from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from loguru import logger

from app.db.models import get_db
from app.models.push_token import PushNotificationToken
from app.core.security import get_current_user_id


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
