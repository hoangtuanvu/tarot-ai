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
import re
from datetime import datetime, timezone
from functools import lru_cache
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from loguru import logger
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, update

from app.models.push_token import PushNotificationToken
from app.models.user_settings import UserSettings
from app.core.config import settings


# ── Bilingual helpers ─────────────────────────────────────────────────────────

# Vietnamese timezones whose users should receive Vietnamese push copy.
# All other timezones default to English.
# / Múi giờ Việt Nam → gửi tiếng Việt; còn lại → tiếng Anh.
_VI_TIMEZONES: frozenset[str] = frozenset({
    "Asia/Ho_Chi_Minh",
    "Asia/Saigon",
    "Asia/Hanoi",
})


def _is_vietnamese_timezone(tz_name: str | None) -> bool:
    return (tz_name or "Asia/Ho_Chi_Minh") in _VI_TIMEZONES


def _summarize_message(text: str | None, max_chars: int = 140) -> str | None:
    """Return the first sentence of *text*, truncated to *max_chars*.

    Used to extract a 1-line summary of today's daily-card message so the
    user can catch up at a glance from the notification banner.

    / Lấy câu đầu tiên của *text*, cắt ngắn xuống *max_chars* ký tự — để
    người dùng có thể "catchup nhanh" thông điệp hôm nay ngay từ notification.
    """
    if not text:
        return None
    cleaned = " ".join(text.split())
    if not cleaned:
        return None
    # Take up to the first sentence boundary; fall back to the full string.
    # / Cắt đến dấu câu đầu tiên; nếu không có thì giữ nguyên.
    match = re.search(r"[.!?…](\s|$)", cleaned)
    first = cleaned[: match.start() + 1] if match else cleaned
    if len(first) > max_chars:
        first = first[: max_chars - 1].rstrip() + "…"
    return first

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

    The body includes a short summary of today's daily-card message so the
    user can catch up at a glance without opening the app.

    Duplicate guard is atomic: ``morning_notified_date`` is reserved via a
    conditional ``UPDATE … WHERE morning_notified_date IS NULL OR != today``
    *before* any push is dispatched, so concurrent scheduler runs can never
    both pass the guard for the same user (defence in depth alongside
    APScheduler's ``max_instances=1``).

    / Gửi thông báo buổi sáng cho người dùng có giờ cài đặt (cả giờ lẫn phút)
    khớp với UTC hiện tại. Phần body kèm 1 câu tóm tắt "thông điệp hôm nay"
    để người dùng catchup nhanh. Khóa morning_notified_date được đặt trước
    khi gửi (atomic UPDATE) để tránh gửi trùng kể cả khi scheduler chạy chồng.
    """
    # Late import to avoid a circular dependency with insights_service which
    # transitively imports notification helpers via app.models.
    # / Import muộn để tránh circular import qua app.models.
    from app.services.insights_service import get_or_create_daily_insight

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

            local_today = local_now.date()

            # Guard 2 — atomic date dedup. Reserve today's slot via a
            # conditional UPDATE; if 0 rows are affected, another concurrent
            # run already sent today's notification and we skip.
            # / Đặt khóa atomic: UPDATE có điều kiện. Nếu không có row nào
            # bị update nghĩa là đã có job khác gửi rồi → bỏ qua.
            reserve_stmt = (
                update(UserSettings)
                .where(
                    UserSettings.id == user_setting.id,
                    (UserSettings.morning_notified_date == None)  # noqa: E711
                    | (UserSettings.morning_notified_date != local_today),
                )
                .values(morning_notified_date=local_today)
                .execution_options(synchronize_session=False)
            )
            reserve_result = await db.execute(reserve_stmt)
            await db.commit()
            if reserve_result.rowcount == 0:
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

            # Build the 1-sentence summary of today's daily-card message.
            # Best-effort: failure here must not block the notification.
            # / Lấy tóm tắt "thông điệp hôm nay"; nếu lỗi vẫn gửi notification mặc định.
            summary_vi: str | None = None
            summary_en: str | None = None
            try:
                insight = await get_or_create_daily_insight(
                    user_id=user_setting.user_id,
                    date_obj=local_today,
                    insight_type="daily",
                    db=db,
                    tz_name=user_setting.timezone,
                )
                summary_vi = _summarize_message(insight.content_vi)
                summary_en = _summarize_message(insight.content_en)
            except Exception as exc:
                logger.warning(
                    f"Could not build morning summary for user {user_setting.user_id}: {exc}"
                )

            is_vi = _is_vietnamese_timezone(user_setting.timezone)
            if is_vi:
                title = "🌅 Lá bài hôm nay của bạn"
                body = summary_vi or "Hãy mở app để xem thông điệp cho ngày hôm nay 🌸"
            else:
                title = "🌅 Your card for today"
                body = summary_en or "Open the app to see today's message 🌸"

            tasks = [
                _dispatch_and_cleanup(
                    row,
                    title,
                    body,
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
            await db.commit()  # persist any stale-token deletions
        except Exception as e:
            logger.error(
                f"Morning notification failed for user {user_setting.user_id}: {e}"
            )


EVENING_TITLE_VI = "🌙 Nhắc nhở buổi tối"
EVENING_BODY_VI  = "Dành 5 phút để nhìn lại hành trình chữa lành hôm nay của bạn 🌸"

EVENING_TITLE_EN = "🌙 Evening reflection"
EVENING_BODY_EN  = "Take 5 minutes to reflect on your healing journey today 🌸"

# Backward-compat aliases used by tests that were written against the old constants.
EVENING_TITLE = EVENING_TITLE_VI
EVENING_BODY  = EVENING_BODY_VI


async def send_evening_reminders(db: AsyncSession) -> None:
    """Send a single fixed evening reminder to all users who have it enabled.

    Copy (title + body) is chosen per-user based on their configured timezone:
    Vietnamese timezones receive Vietnamese text, all others receive English.

    / Gửi nhắc nhở tối cho tất cả người dùng đã bật tính năng. Nội dung
    (tiếng Việt / tiếng Anh) được chọn theo múi giờ của từng người dùng.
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

            if _is_vietnamese_timezone(getattr(user_setting, "timezone", None)):
                title, body = EVENING_TITLE_VI, EVENING_BODY_VI
            else:
                title, body = EVENING_TITLE_EN, EVENING_BODY_EN

            tasks = [
                _dispatch_and_cleanup(
                    row,
                    title,
                    body,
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


WEEKLY_TITLE_VI = "🌟 Tổng kết tuần của bạn đã sẵn sàng"
WEEKLY_BODY_VI  = "Xem lại hành trình chữa lành của bạn trong tuần qua"

WEEKLY_TITLE_EN = "🌟 Your weekly reflection is ready"
WEEKLY_BODY_EN  = "Look back on your healing journey from the past week"


async def send_weekly_insights_notification(db: AsyncSession) -> None:
    """Send weekly deep-dive ready notification to all eligible users.

    Copy (title + body) is chosen per-user based on their configured timezone:
    Vietnamese timezones receive Vietnamese text, all others receive English.

    / Gửi thông báo tổng kết tuần cho tất cả người dùng đủ điều kiện. Nội dung
    (tiếng Việt / tiếng Anh) được chọn theo múi giờ của từng người dùng.
    """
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

            if _is_vietnamese_timezone(getattr(user_setting, "timezone", None)):
                title, body = WEEKLY_TITLE_VI, WEEKLY_BODY_VI
            else:
                title, body = WEEKLY_TITLE_EN, WEEKLY_BODY_EN

            tasks = [
                _dispatch_and_cleanup(
                    row,
                    title,
                    body,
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
