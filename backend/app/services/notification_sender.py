"""
notification_sender.py — Native push notifications (no Expo required).

iOS  → Apple APNs HTTP/2 via aioapns (token-based auth, p8 key)
Android → Firebase Cloud Messaging via firebase-admin

Required env vars:
  iOS:     APNS_KEY_P8, APNS_KEY_ID, APNS_TEAM_ID, APNS_BUNDLE_ID, APNS_USE_SANDBOX
  Android: FIREBASE_CREDENTIALS_JSON
"""

import asyncio
import json
from datetime import datetime, timezone
from functools import lru_cache
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from loguru import logger
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.models.push_token import PushNotificationToken
from app.models.user_settings import UserSettings
from app.core.config import settings

BATCH_SIZE = 100


# ── APNs sender (iOS) ─────────────────────────────────────────────────────────

_BAD_ENV_REASON = "BadEnvironmentKeyInToken"
# APNs error codes that mean the token is permanently invalid and should be removed.
_BAD_TOKEN_REASONS: frozenset[str] = frozenset({"BadDeviceToken", "Unregistered"})

def _build_apns_key() -> str | None:
    """Return a PEM-formatted APNs key string, or None if unconfigured."""
    key = settings.APNS_KEY_P8
    if not key or not settings.APNS_KEY_ID or not settings.APNS_TEAM_ID:
        return None
    # Env vars often store only the base64 body of the .p8 file (no PEM
    # header/footer). PyJWT's ES256 backend requires proper PEM format
    # with -----BEGIN PRIVATE KEY----- markers, so we normalise here.
    if not key.strip().startswith("-----"):
        body = "".join(key.strip().split())  # strip all whitespace
        wrapped = "\n".join(body[i : i + 64] for i in range(0, len(body), 64))
        key = f"-----BEGIN PRIVATE KEY-----\n{wrapped}\n-----END PRIVATE KEY-----"
    return key


@lru_cache(maxsize=2)
def _get_apns_client(use_sandbox: bool = False):
    """Lazy-init APNs client for the given environment. Cached per environment."""
    try:
        from aioapns import APNs  # type: ignore[import]

        key = _build_apns_key()
        if key is None:
            logger.warning(
                "APNs credentials not configured — iOS push will be skipped."
            )
            return None

        return APNs(
            key=key,
            key_id=settings.APNS_KEY_ID,
            team_id=settings.APNS_TEAM_ID,
            topic=settings.APNS_BUNDLE_ID,
            use_sandbox=use_sandbox,
        )
    except ImportError:
        logger.warning(
            "aioapns not installed — iOS push disabled. Run: pip install aioapns"
        )
        return None


async def _send_apns(token: str, title: str, body: str, data: dict) -> str:
    """Send one iOS push via APNs.

    Tries the configured environment first (APNS_USE_SANDBOX). On
    ``BadEnvironmentKeyInToken`` automatically retries with the opposite
    environment — handles dev-build (sandbox) tokens on a production server.

    Returns:
      ``'ok'``        — delivered successfully
      ``'bad_token'`` — token is invalid/unregistered; caller should purge it
      ``'error'``     — transient or unknown failure; keep the token
    """
    try:
        from aioapns import NotificationRequest  # type: ignore[import]

        message = {
            "aps": {
                "alert": {"title": title, "body": body},
                "sound": "default",
                "badge": 1,
            },
            **{k: str(v) for k, v in data.items()},
        }

        for idx, use_sandbox in enumerate(
            (settings.APNS_USE_SANDBOX, not settings.APNS_USE_SANDBOX)
        ):
            client = _get_apns_client(use_sandbox=use_sandbox)
            if client is None:
                return 'error'

            request = NotificationRequest(device_token=token, message=message)
            result = await client.send_notification(request)

            if result.is_successful:
                if use_sandbox != settings.APNS_USE_SANDBOX:
                    env = "sandbox" if use_sandbox else "production"
                    logger.info(
                        f"APNs fallback ({env}) succeeded for token ...{token[-6:]}. "
                        "Update APNS_USE_SANDBOX or re-register the token to avoid the extra hop."
                    )
                return 'ok'

            retry_on_first = result.description in _BAD_TOKEN_REASONS and idx == 0
            if result.description == _BAD_ENV_REASON or retry_on_first:
                # Retry with the opposite environment.
                # ``BadDeviceToken`` on the first attempt can be APNs reporting an
                # environment mismatch instead of the more specific
                # ``BadEnvironmentKeyInToken`` (observed on newer APNs responses).
                other = 'sandbox' if not use_sandbox else 'production'
                logger.debug(
                    f"APNs {result.description} for token ...{token[-6:]} "
                    f"on {'sandbox' if use_sandbox else 'production'} endpoint, "
                    f"retrying with {other} endpoint."
                )
                continue

            if result.description in _BAD_TOKEN_REASONS:
                # Second attempt also rejected — token is genuinely invalid.
                logger.warning(
                    f"APNs invalid token ...{token[-6:]}: {result.description} "
                    "(both environments tried) — will purge."
                )
                return 'bad_token'

            logger.warning(f"APNs error for token ...{token[-6:]}: {result.description}")
            return 'error'

        # Both environments returned a bad-token error.
        logger.warning(f"APNs token ...{token[-6:]} rejected by both environments — will purge.")
        return 'bad_token'
    except Exception as e:
        logger.error(f"APNs send failed: {e}")
        return 'error'



# ── FCM sender (Android) ──────────────────────────────────────────────────────


@lru_cache(maxsize=1)
def _get_firebase_app():
    """Lazy-init Firebase Admin. Cached so we only initialize once."""
    try:
        import firebase_admin  # type: ignore[import]
        from firebase_admin import credentials  # type: ignore[import]

        if not settings.FIREBASE_CREDENTIALS_JSON:
            logger.warning(
                "FIREBASE_CREDENTIALS_JSON not configured — Android push will be skipped."
            )
            return None
        if firebase_admin._apps:
            return firebase_admin.get_app()
        cred_dict = json.loads(settings.FIREBASE_CREDENTIALS_JSON)
        cred = credentials.Certificate(cred_dict)
        return firebase_admin.initialize_app(cred)
    except ImportError:
        logger.warning(
            "firebase-admin not installed — Android push disabled. Run: pip install firebase-admin"
        )
        return None
    except Exception as e:
        logger.error(f"Firebase init failed: {e}")
        return None


async def _send_fcm(token: str, title: str, body: str, data: dict) -> str:
    """Send one Android push via Firebase FCM.

    Returns:
      ``'ok'``        — delivered successfully
      ``'bad_token'`` — token is invalid/unregistered; caller should purge it
      ``'error'``     — transient or unknown failure
    """
    try:
        from firebase_admin import messaging  # type: ignore[import]

        app = _get_firebase_app()
        if app is None:
            return False
        message = messaging.Message(
            token=token,
            notification=messaging.Notification(title=title, body=body),
            data={k: str(v) for k, v in data.items()},
            android=messaging.AndroidConfig(priority="high"),
        )
        # firebase-admin send() is synchronous — offload to thread pool
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(None, messaging.send, message)
        return 'ok'
    except Exception as e:
        try:
            from firebase_admin import messaging as _msg  # type: ignore[import]
            if isinstance(e, _msg.UnregisteredError):
                logger.warning(f"FCM unregistered token ...{token[-6:]} — will purge.")
                return 'bad_token'
        except ImportError:
            pass
        logger.error(f"FCM send failed: {e}")
        return 'error'


# ── Dispatch ──────────────────────────────────────────────────────────────────


async def _dispatch(
    token: str, platform: str, title: str, body: str, data: dict
) -> str:
    """Route a notification to the correct native sender based on platform.

    Returns ``'ok'``, ``'bad_token'``, or ``'error'``.
    """
    if platform == "ios":
        return await _send_apns(token, title, body, data)
    elif platform == "android":
        return await _send_fcm(token, title, body, data)
    else:
        logger.warning(
            f"Unknown platform '{platform}' — skipping token ...{token[-6:]}"
        )
        return 'error'


async def _dispatch_and_cleanup(
    row: "PushNotificationToken",
    title: str,
    body: str,
    data: dict,
    db: AsyncSession,
) -> None:
    """Dispatch a notification for a single token row; mark the row for
    deletion if the token is permanently invalid (BadDeviceToken / Unregistered).

    Intentionally does *not* call ``db.flush()`` — callers must commit after
    ``asyncio.gather`` so that concurrent invocations don't race on the session.
    """
    result = await _dispatch(row.device_token, row.platform, title, body, data)
    if result == 'bad_token':
        try:
            await db.delete(row)  # marks for deletion; no flush here
            logger.info(
                f"Purged stale push token ...{row.device_token[-6:]} "
                f"(user_id={row.user_id}) — token was invalid or unregistered."
            )
        except Exception as exc:
            logger.warning(f"Failed to mark stale token for deletion: {exc}")


# ── Public API ────────────────────────────────────────────────────────────────

def _unique_by_token(
    rows: list["PushNotificationToken"],
) -> list["PushNotificationToken"]:
    """Return rows deduplicated by ``device_token``.

    The DB schema lets one user own multiple rows (different ``device_id``)
    — e.g. after reinstalling the app, a fresh ``device_id`` is generated
    client-side but APNs may return the same ``device_token``. Sending to
    every row in that case produces duplicate notifications on the same
    device. Keeping only the first row per unique token fixes this without
    touching the DB; stale rows are eventually purged by ``_dispatch_and_cleanup``.

    / Loại trùng theo ``device_token``: cùng một máy có thể có nhiều row với
    ``device_id`` khác nhau (do user cài lại app sinh device_id mới) nhưng
    APNs token thì giống nhau → gửi 2 lần sẽ bị trùng notification.
    """
    seen: set[str] = set()
    unique: list["PushNotificationToken"] = []
    for r in rows:
        if r.device_token in seen:
            continue
        seen.add(r.device_token)
        unique.append(r)
    return unique

async def send_push_notification(
    tokens: list[str],
    title: str,
    body: str,
    data: dict = {},
    platform: str = "ios",
) -> None:
    """Send push to a list of native device tokens (all same platform)."""
    if not tokens:
        return
    tasks = [_dispatch(t, platform, title, body, data) for t in tokens]
    await asyncio.gather(*tasks, return_exceptions=True)


async def send_morning_notifications(
    db: AsyncSession, utc_now: datetime | None = None
) -> None:
    """Send morning card-of-day notification to users whose configured local time
    (hour AND minute) matches the current UTC time.

    The scheduler fires every 30 minutes (:00 and :30); this function checks both
    hour and minute so only users whose exact configured time matches receive a push.
    A DB-level ``morning_notified_date`` guard prevents duplicates if the scheduler
    replays a job after a server restart.

    / Gửi thông báo buổi sáng cho người dùng có giờ cài đặt (cả giờ lẫn phút) khớp
    với giờ UTC hiện tại. Cột morning_notified_date ngăn gửi trùng khi scheduler
    chạy lại sau restart.
    """
    now_utc = utc_now or datetime.now(tz=timezone.utc)

    result = await db.execute(
        select(UserSettings).where(UserSettings.notifications_enabled == True)
    )
    settings_list = result.scalars().all()

    for user_setting in settings_list:
        try:
            try:
                tz = ZoneInfo(user_setting.timezone or "Asia/Ho_Chi_Minh")
            except ZoneInfoNotFoundError:
                tz = ZoneInfo("Asia/Ho_Chi_Minh")

            local_now = now_utc.astimezone(tz)
            local_hour = local_now.hour
            local_minute = local_now.minute

            # Guard 1 — time match: both hour and minute must match the configured time.
            # / Kiểm tra giờ VÀ phút khớp với giờ đã cài đặt.
            if local_hour != user_setting.get_morning_hour():
                continue
            if local_minute != user_setting.get_morning_minute():
                continue

            # Guard 2 — date dedup: skip if already sent today (local date).
            # Prevents duplicate sends on scheduler misfire replay after server restart.
            # / Bỏ qua nếu đã gửi hôm nay, tránh gửi trùng khi server restart.
            local_today = local_now.date()
            if user_setting.morning_notified_date == local_today:
                logger.debug(
                    f"Morning notification already sent today for user {user_setting.user_id} "
                    f"({local_today}) — skipping duplicate."
                )
                continue

            token_result = await db.execute(
                select(PushNotificationToken).where(
                    PushNotificationToken.user_id == user_setting.user_id
                )
            )
            rows = token_result.scalars().all()
            if not rows:
                continue
            unique_rows = _unique_by_token(rows)

            tasks = [
                _dispatch_and_cleanup(
                    row,
                    "🌅 Lá bài hôm nay của bạn",
                    "Hãy mở app để xem thông điệp cho ngày hôm nay",
                    # `type` is the primary routing key on the frontend.
                    # `screen` is kept for backward-compat with older app builds.
                    # / `type` là key chính để route phía frontend.
                    # `screen` giữ lại cho app version cũ.
                    {"type": "morning_insight", "screen": "insights"},
                    db,
                )
                for row in unique_rows
            ]
            await asyncio.gather(*tasks, return_exceptions=True)

            # Mark as sent for today before committing so the guard is durable.
            user_setting.morning_notified_date = local_today
            await db.commit()  # persist date guard + any stale-token deletions
        except Exception as e:
            logger.error(
                f"Morning notification failed for user {user_setting.user_id}: {e}"
            )


EVENING_TITLE = "🌙 Nhắc nhở buổi tối"
EVENING_BODY = "Dành 5 phút để nhìn lại hành trình chữa lành hôm nay của bạn 🌸"


async def send_evening_reminders(db: AsyncSession) -> None:
    """Send a single fixed evening reminder to all users who have it enabled.

    No per-user activity checks — one consistent notification for everyone.
    / Gửi 1 thông báo tối cố định cho tất cả người dùng đã bật tính năng này.
    Không kiểm tra hoạt động của từng người — 1 nội dung nhất quán cho tất cả.
    """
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
            token_result = await db.execute(
                select(PushNotificationToken).where(
                    PushNotificationToken.user_id == user_setting.user_id
                )
            )
            rows = token_result.scalars().all()
            if not rows:
                continue
            unique_rows = _unique_by_token(rows)

            tasks = [
                _dispatch_and_cleanup(
                    row,
                    EVENING_TITLE,
                    EVENING_BODY,
                    # `type` is the primary routing key on the frontend.
                    # `screen` is kept for backward-compat with older app builds.
                    # / `type` là key chính để route phía frontend.
                    # `screen` giữ lại cho app version cũ.
                    {"type": "evening_reminder", "screen": "reflect"},
                    db,
                )
                for row in unique_rows
            ]
            await asyncio.gather(*tasks, return_exceptions=True)
            await db.commit()  # persist any stale-token deletions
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
            rows = token_result.scalars().all()
            if not rows:
                continue
            unique_rows = _unique_by_token(rows)

            tasks = [
                _dispatch_and_cleanup(
                    row,
                    "🌟 Tổng kết tuần của bạn đã sẵn sàng",
                    "Xem lại hành trình chữa lành của bạn trong tuần qua",
                    # `type` is the primary routing key on the frontend.
                    # `screen` is kept for backward-compat with older app builds.
                    # / `type` là key chính để route phía frontend.
                    # `screen` giữ lại cho app version cũ.
                    {"type": "weekly_insight", "screen": "insights"},
                    db,
                )
                for row in unique_rows
            ]
            await asyncio.gather(*tasks, return_exceptions=True)
            await db.commit()  # persist any stale-token deletions
        except Exception as e:
            logger.error(
                f"Weekly notification failed for user {user_setting.user_id}: {e}"
            )
