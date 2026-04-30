import httpx
from datetime import date, datetime
from loguru import logger
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, func

from app.models.push_token import PushNotificationToken
from app.models.user_settings import UserSettings
from app.models.journal import JournalEntry
from app.models.gratitude import GratitudeEntry
from app.models.reading import Reading

EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"
BATCH_SIZE = 100


def _build_morning_message(token: str, card_name: str, card_reversed: bool) -> dict:
    """Build a single morning push message payload."""
    orientation = "Ngược" if card_reversed else "Xuôi"
    return {
        "to": token,
        "title": "🌅 Lá bài hôm nay của bạn",
        "body": f"{card_name} ({orientation}) — Hãy mở app để xem thông điệp cho ngày hôm nay",
        "sound": "default",
        "badge": 1,
        "data": {"screen": "insights"},
    }


def _build_evening_message(token: str, missing_features: list[str]) -> dict:
    """Build an evening reminder push message."""
    missing_count = len(missing_features)
    if missing_count >= 3:
        body = "Hôm nay bạn chưa bắt đầu hành trình chữa lành. Chỉ cần 5 phút thôi!"
    else:
        body = f"Còn {missing_count} bước nữa để hoàn thành hành trình hôm nay ✨"
    return {
        "to": token,
        "title": "🌙 Nhắc nhở buổi tối",
        "body": body,
        "sound": "default",
        "badge": 1,
        "data": {"screen": "home"},
    }


async def send_push_notification(
    tokens: list[str], title: str, body: str, data: dict = {}
) -> None:
    """Send push notifications to a list of tokens, batching at BATCH_SIZE."""
    if not tokens:
        return

    batches = [tokens[i : i + BATCH_SIZE] for i in range(0, len(tokens), BATCH_SIZE)]

    async with httpx.AsyncClient(timeout=10.0) as client:
        for batch in batches:
            messages = [
                {
                    "to": token,
                    "title": title,
                    "body": body,
                    "data": data,
                    "sound": "default",
                    "badge": 1,
                }
                for token in batch
            ]
            try:
                resp = await client.post(EXPO_PUSH_URL, json=messages)
                resp_data = resp.json()
                for item in resp_data.get("data", []):
                    if item.get("status") == "error":
                        logger.warning(f"Expo push error: {item.get('message')}")
            except Exception as e:
                logger.error(f"Failed to send push batch: {e}")


async def send_morning_notifications(db: AsyncSession) -> None:
    """Send morning card-of-day notification to all eligible users."""
    result = await db.execute(
        select(UserSettings).where(UserSettings.notifications_enabled == True)
    )
    settings_list = result.scalars().all()

    for user_setting in settings_list:
        try:
            token_result = await db.execute(
                select(PushNotificationToken).where(
                    PushNotificationToken.user_id == user_setting.user_id
                )
            )
            tokens = [t.expo_push_token for t in token_result.scalars().all()]

            if not tokens:
                continue

            messages = [
                _build_morning_message(token, "Lá bài hôm nay", False)
                for token in tokens
            ]

            async with httpx.AsyncClient(timeout=10.0) as client:
                batches = [
                    messages[i : i + BATCH_SIZE]
                    for i in range(0, len(messages), BATCH_SIZE)
                ]
                for batch in batches:
                    try:
                        await client.post(EXPO_PUSH_URL, json=batch)
                    except Exception as e:
                        logger.error(f"Morning notification batch failed: {e}")
        except Exception as e:
            logger.error(
                f"Morning notification failed for user {user_setting.user_id}: {e}"
            )


async def send_evening_reminders(db: AsyncSession) -> None:
    """Send evening reminder to users who haven't completed all 3 features today."""
    today = date.today()
    today_start = datetime(today.year, today.month, today.day, 0, 0, 0)
    today_end = datetime(today.year, today.month, today.day, 23, 59, 59)

    result = await db.execute(
        select(UserSettings).where(
            and_(
                UserSettings.notifications_enabled == True,
                UserSettings.evening_reminder_enabled == True,
            )
        )
    )
    settings_list = result.scalars().all()

    for user_setting in settings_list:
        try:
            missing = []

            j_result = await db.execute(
                select(func.count(JournalEntry.id)).where(
                    and_(
                        JournalEntry.user_id == user_setting.user_id,
                        JournalEntry.timestamp >= today_start,
                        JournalEntry.timestamp <= today_end,
                    )
                )
            )
            if (j_result.scalar() or 0) == 0:
                missing.append("journal")

            g_result = await db.execute(
                select(func.count(GratitudeEntry.id)).where(
                    and_(
                        GratitudeEntry.user_id == user_setting.user_id,
                        GratitudeEntry.timestamp >= today_start,
                        GratitudeEntry.timestamp <= today_end,
                    )
                )
            )
            if (g_result.scalar() or 0) == 0:
                missing.append("gratitude")

            r_result = await db.execute(
                select(func.count(Reading.id)).where(
                    and_(
                        Reading.user_id == user_setting.user_id,
                        Reading.created_at >= today_start,
                        Reading.created_at <= today_end,
                    )
                )
            )
            if (r_result.scalar() or 0) == 0:
                missing.append("tarot")

            if not missing:
                continue

            token_result = await db.execute(
                select(PushNotificationToken).where(
                    PushNotificationToken.user_id == user_setting.user_id
                )
            )
            tokens = [t.expo_push_token for t in token_result.scalars().all()]

            if not tokens:
                continue

            messages = [_build_evening_message(token, missing) for token in tokens]
            async with httpx.AsyncClient(timeout=10.0) as client:
                batches = [
                    messages[i : i + BATCH_SIZE]
                    for i in range(0, len(messages), BATCH_SIZE)
                ]
                for batch in batches:
                    try:
                        await client.post(EXPO_PUSH_URL, json=batch)
                    except Exception as e:
                        logger.error(f"Evening reminder batch failed: {e}")
        except Exception as e:
            logger.error(
                f"Evening reminder failed for user {user_setting.user_id}: {e}"
            )


async def send_weekly_insights_notification(db: AsyncSession) -> None:
    """Send weekly deep-dive ready notification to all eligible users."""
    result = await db.execute(
        select(UserSettings).where(UserSettings.notifications_enabled == True)
    )
    settings_list = result.scalars().all()

    for user_setting in settings_list:
        try:
            token_result = await db.execute(
                select(PushNotificationToken).where(
                    PushNotificationToken.user_id == user_setting.user_id
                )
            )
            tokens = [t.expo_push_token for t in token_result.scalars().all()]

            if not tokens:
                continue

            await send_push_notification(
                tokens,
                "🌟 Tổng kết tuần của bạn đã sẵn sàng",
                "Xem lại hành trình chữa lành của bạn trong tuần qua",
                {"screen": "insights"},
            )
        except Exception as e:
            logger.error(
                f"Weekly notification failed for user {user_setting.user_id}: {e}"
            )
