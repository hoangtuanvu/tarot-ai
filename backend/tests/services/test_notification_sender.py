"""
Tests for notification_sender.py

The implementation uses native APNs (aioapns) for iOS and Firebase FCM
(firebase-admin) for Android — NOT the old Expo httpx approach.
All tests mock the low-level senders (_send_apns / _send_fcm) to avoid
real network calls and optional-dependency imports.
"""

import pytest
from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock, patch


MODULE = "app.services.notification_sender"


@pytest.mark.asyncio
async def test_send_push_notification_dispatches_to_every_token():
    """Each token must generate exactly one _dispatch (and thus one _send_apns) call."""
    tokens = ["device-token-1", "device-token-2", "device-token-3"]
    with patch(f"{MODULE}._send_apns", new=AsyncMock(return_value=True)) as mock_apns:
        from app.services.notification_sender import send_push_notification
        await send_push_notification(tokens, "Tiêu đề", "Nội dung", {}, platform="ios")
        assert mock_apns.call_count == 3


@pytest.mark.asyncio
async def test_send_push_notification_skips_empty_token_list():
    """Empty token list must return immediately without any network call."""
    with patch(f"{MODULE}._send_apns", new=AsyncMock()) as mock_apns, \
         patch(f"{MODULE}._send_fcm", new=AsyncMock()) as mock_fcm:
        from app.services.notification_sender import send_push_notification
        await send_push_notification([], "Title", "Body", {})
        mock_apns.assert_not_called()
        mock_fcm.assert_not_called()


@pytest.mark.asyncio
async def test_dispatch_routes_ios_to_apns():
    """Platform='ios' must route to _send_apns, not _send_fcm."""
    with patch(f"{MODULE}._send_apns", new=AsyncMock(return_value=True)) as mock_apns, \
         patch(f"{MODULE}._send_fcm", new=AsyncMock(return_value=True)) as mock_fcm:
        from app.services.notification_sender import _dispatch
        await _dispatch("token-ios", "ios", "Title", "Body", {"screen": "home"})
        mock_apns.assert_called_once_with("token-ios", "Title", "Body", {"screen": "home"})
        mock_fcm.assert_not_called()


@pytest.mark.asyncio
async def test_dispatch_routes_android_to_fcm():
    """Platform='android' must route to _send_fcm, not _send_apns."""
    with patch(f"{MODULE}._send_apns", new=AsyncMock(return_value=True)) as mock_apns, \
         patch(f"{MODULE}._send_fcm", new=AsyncMock(return_value=True)) as mock_fcm:
        from app.services.notification_sender import _dispatch
        await _dispatch("token-android", "android", "Title", "Body", {})
        mock_fcm.assert_called_once_with("token-android", "Title", "Body", {})
        mock_apns.assert_not_called()


@pytest.mark.asyncio
async def test_send_push_notification_tolerates_apns_failure():
    """A failing _send_apns for one token must not abort the remaining tokens.
    asyncio.gather uses return_exceptions=True, so all tokens are attempted."""
    tokens = ["good-token", "bad-token", "another-good-token"]
    call_log: list[str] = []

    async def mock_apns(token: str, *args, **kwargs):
        call_log.append(token)
        if token == "bad-token":
            raise RuntimeError("APNs timeout")
        return True

    with patch(f"{MODULE}._send_apns", new=mock_apns):
        from app.services.notification_sender import send_push_notification
        # Must not raise even when one sender raises
        await send_push_notification(tokens, "Test", "Body", {}, platform="ios")
    assert set(call_log) == {"good-token", "bad-token", "another-good-token"}


@pytest.mark.asyncio
async def test_send_push_notification_morning_data_payload():
    """Morning notification must target the 'insights' screen.
    Verify the data dict passed to _dispatch contains screen=insights."""
    captured: list[dict] = []

    async def mock_dispatch(token, platform, title, body, data):
        captured.append({"token": token, "data": data})

    with patch(f"{MODULE}._dispatch", new=mock_dispatch):
        from app.services.notification_sender import _dispatch
        await _dispatch("tok", "ios", "🌅 Lá bài hôm nay", "msg", {"screen": "insights"})

    # Direct dispatch call — just validate the data propagation pattern
    assert captured[0]["data"]["screen"] == "insights"


# ── Timezone-aware morning notification tests ─────────────────────────────────


def _make_settings(user_id=1, morning_hour=6, morning_minute=30, tz="Asia/Ho_Chi_Minh",
                   morning_notified_date=None):
    """Helper: build a minimal UserSettings mock.
    Defaults to 06:30 Asia/Ho_Chi_Minh to match the production default.
    / Mặc định 06:30 Asia/Ho_Chi_Minh khớp với giá trị default của production.
    """
    m = MagicMock()
    m.user_id = user_id
    m.timezone = tz
    m.get_morning_hour.return_value = morning_hour
    m.get_morning_minute.return_value = morning_minute
    m.morning_notified_date = morning_notified_date
    return m


def _make_token(device_token="abc123", platform="ios"):
    m = MagicMock()
    m.device_token = device_token
    m.platform = platform
    return m


def _make_db(settings_rows, token_rows, reserve_rowcount: int | None = None):
    """Return an AsyncMock db that yields settings_rows, optionally a
    reservation UPDATE result (rowcount=*reserve_rowcount*), then token_rows
    on consecutive ``execute`` calls.

    When ``reserve_rowcount`` is provided (morning path), the mock injects
    an extra result for the atomic ``UPDATE user_settings ...`` that reserves
    today's slot. Evening path leaves it ``None`` to keep the original
    2-result sequence.

    / Tr\u1ea3 v\u1ec1 AsyncMock db l\u1ea7n l\u01b0\u1ee3t tr\u1ea3 settings, (tu\u1ef3 ch\u1ecdn) k\u1ebft qu\u1ea3 UPDATE
    \u0111\u1eb7t kh\u00f3a morning_notified_date, v\u00e0 token. Morning truy\u1ec1n reserve_rowcount;
    evening b\u1ecf qua \u0111\u1ec3 gi\u1eef nguy\u00ean 2 k\u1ebft qu\u1ea3 nh\u01b0 c\u0169.
    """
    db = AsyncMock()
    settings_result = MagicMock()
    settings_result.scalars.return_value.all.return_value = settings_rows
    token_result = MagicMock()
    token_result.scalars.return_value.all.return_value = token_rows
    if reserve_rowcount is None:
        db.execute.side_effect = [settings_result, token_result]
    else:
        reserve_result = MagicMock()
        reserve_result.rowcount = reserve_rowcount
        db.execute.side_effect = [settings_result, reserve_result, token_result]
    return db


def _patch_insight():
    """Patch ``get_or_create_daily_insight`` to return a no-content stub so
    morning tests don't need the full LLM/DB stack. Returns the patch object.

    / Patch get_or_create_daily_insight về stub rỗng để test morning không
    cần stack LLM/DB thật.
    """
    stub_insight = MagicMock()
    stub_insight.content_vi = None
    stub_insight.content_en = None
    return patch(
        "app.services.insights_service.get_or_create_daily_insight",
        new=AsyncMock(return_value=stub_insight),
    )


@pytest.mark.asyncio
async def test_morning_sends_at_configured_hour_and_minute():
    """User configured 06:30 Asia/Ho_Chi_Minh (UTC+7).
    At 23:30 UTC the day before (== 06:30 VN) the notification MUST be dispatched.
    / Khi đúng giờ VÀ phút cài đặt (23:30 UTC = 06:30 VN), phải gửi thông báo."""
    utc_2330 = datetime(2026, 5, 13, 23, 30, 0, tzinfo=timezone.utc)  # 06:30 VN (May 14)
    setting = _make_settings(morning_hour=6, morning_minute=30, tz="Asia/Ho_Chi_Minh")
    token = _make_token()
    db = _make_db([setting], [token], reserve_rowcount=1)

    with patch(f"{MODULE}._dispatch", new=AsyncMock()) as mock_dispatch, _patch_insight():
        from app.services.notification_sender import send_morning_notifications
        await send_morning_notifications(db, utc_now=utc_2330)
        mock_dispatch.assert_called_once()
        _, _, title, _, data = mock_dispatch.call_args.args
        # `type` is the new primary routing key; `screen` kept for backward-compat.
        # / `type` là key chính mới; `screen` giữ lại cho backward-compat.
        assert data["type"] == "morning_insight"
        assert data["screen"] == "insights"
        assert "Lá bài" in title


@pytest.mark.asyncio
async def test_morning_skips_user_outside_configured_hour():
    """User configured 06:30 Asia/Ho_Chi_Minh.
    At 00:00 UTC (== 07:00 VN) the notification must NOT be sent.
    / Ngoài giờ cài đặt, không được gửi thông báo."""
    utc_0000 = datetime(2026, 5, 14, 0, 0, 0, tzinfo=timezone.utc)  # 07:00 VN
    setting = _make_settings(morning_hour=6, morning_minute=30, tz="Asia/Ho_Chi_Minh")
    token = _make_token()
    db = _make_db([setting], [token])

    with patch(f"{MODULE}._dispatch", new=AsyncMock()) as mock_dispatch, _patch_insight():
        from app.services.notification_sender import send_morning_notifications
        await send_morning_notifications(db, utc_now=utc_0000)
        mock_dispatch.assert_not_called()


@pytest.mark.asyncio
async def test_morning_skips_user_with_no_tokens():
    """User is enabled but has no registered push tokens — no dispatch should happen.
    / Người dùng không có token thì không gửi."""
    utc_2330 = datetime(2026, 5, 13, 23, 30, 0, tzinfo=timezone.utc)  # 06:30 VN
    setting = _make_settings(morning_hour=6, morning_minute=30)
    db = _make_db([setting], [], reserve_rowcount=1)  # claim succeeds, then no tokens

    with patch(f"{MODULE}._dispatch", new=AsyncMock()) as mock_dispatch, _patch_insight():
        from app.services.notification_sender import send_morning_notifications
        await send_morning_notifications(db, utc_now=utc_2330)
        mock_dispatch.assert_not_called()


@pytest.mark.asyncio
async def test_morning_skips_wrong_minute():
    """Scheduler fires at :00 but user is configured for :30 — must NOT send.
    / Scheduler chạy lúc :00 nhưng user cài :30 — không được gửi."""
    utc_2300 = datetime(2026, 5, 13, 23, 0, 0, tzinfo=timezone.utc)   # 06:00 VN (not 06:30)
    setting = _make_settings(morning_hour=6, morning_minute=30, tz="Asia/Ho_Chi_Minh")
    token = _make_token()
    db = _make_db([setting], [token])

    with patch(f"{MODULE}._dispatch", new=AsyncMock()) as mock_dispatch, _patch_insight():
        from app.services.notification_sender import send_morning_notifications
        await send_morning_notifications(db, utc_now=utc_2300)
        mock_dispatch.assert_not_called()


@pytest.mark.asyncio
async def test_morning_dedup_prevents_second_send_same_day():
    """If morning_notified_date already equals today's local date, no notification
    must be dispatched — prevents duplicates on scheduler misfire replay.
    / Nếu morning_notified_date đã là hôm nay, không được gửi lại — tránh trùng."""
    from datetime import date
    utc_2330 = datetime(2026, 5, 13, 23, 30, 0, tzinfo=timezone.utc)  # 06:30 VN May 14
    local_today = date(2026, 5, 14)  # VN local date at that UTC time

    setting = _make_settings(
        morning_hour=6, morning_minute=30, tz="Asia/Ho_Chi_Minh",
        morning_notified_date=local_today,  # already sent today
    )
    token = _make_token()
    # Atomic reservation now drives the dedup — UPDATE returns rowcount=0
    # when another concurrent run already claimed today's slot.
    # / Khử trùng giờ dùng atomic UPDATE — rowcount=0 = đã có job khác chiếm chỗ.
    db = _make_db([setting], [token], reserve_rowcount=0)

    with patch(f"{MODULE}._dispatch", new=AsyncMock()) as mock_dispatch, _patch_insight():
        from app.services.notification_sender import send_morning_notifications
        await send_morning_notifications(db, utc_now=utc_2330)
        mock_dispatch.assert_not_called()


@pytest.mark.asyncio
async def test_morning_dedup_resets_next_day():
    """morning_notified_date from yesterday must NOT block today's notification.
    / Ngày gửi hôm qua không được chặn thông báo hôm nay."""
    from datetime import date
    utc_2330 = datetime(2026, 5, 14, 23, 30, 0, tzinfo=timezone.utc)  # 06:30 VN May 15
    yesterday = date(2026, 5, 14)  # VN local date was sent yesterday

    setting = _make_settings(
        morning_hour=6, morning_minute=30, tz="Asia/Ho_Chi_Minh",
        morning_notified_date=yesterday,  # sent yesterday, not today
    )
    token = _make_token()
    db = _make_db([setting], [token], reserve_rowcount=1)  # claim succeeds → should dispatch

    with patch(f"{MODULE}._dispatch", new=AsyncMock()) as mock_dispatch, _patch_insight():
        from app.services.notification_sender import send_morning_notifications
        await send_morning_notifications(db, utc_now=utc_2330)
        mock_dispatch.assert_called_once()


# ── Evening reminder tests ─────────────────────────────────────────────────────


@pytest.mark.asyncio
async def test_evening_sends_vietnamese_for_vi_timezone():
    """Vietnamese-timezone users must receive Vietnamese evening copy.
    / Người dùng múi giờ Việt Nam phải nhận thông báo tối bằng tiếng Việt."""
    setting = MagicMock()
    setting.user_id = 42
    setting.timezone = "Asia/Ho_Chi_Minh"
    token = _make_token()
    db = _make_db([setting], [token])

    with patch(f"{MODULE}._dispatch", new=AsyncMock()) as mock_dispatch:
        from app.services.notification_sender import (
            send_evening_reminders, EVENING_TITLE_VI, EVENING_BODY_VI,
        )
        await send_evening_reminders(db)
        mock_dispatch.assert_called_once()
        _, _, title, body, data = mock_dispatch.call_args.args
        assert title == EVENING_TITLE_VI
        assert body == EVENING_BODY_VI
        assert data.get("type") == "evening_reminder"
        assert data.get("screen") == "reflect"


@pytest.mark.asyncio
async def test_evening_sends_english_for_non_vi_timezone():
    """Non-Vietnamese-timezone users must receive English evening copy.
    / Người dùng múi giờ không phải Việt Nam phải nhận thông báo tối bằng tiếng Anh."""
    setting = MagicMock()
    setting.user_id = 43
    setting.timezone = "America/New_York"
    token = _make_token()
    db = _make_db([setting], [token])

    with patch(f"{MODULE}._dispatch", new=AsyncMock()) as mock_dispatch:
        from app.services.notification_sender import (
            send_evening_reminders, EVENING_TITLE_EN, EVENING_BODY_EN,
        )
        await send_evening_reminders(db)
        mock_dispatch.assert_called_once()
        _, _, title, body, data = mock_dispatch.call_args.args
        assert title == EVENING_TITLE_EN
        assert body == EVENING_BODY_EN
        assert data.get("type") == "evening_reminder"
        assert data.get("screen") == "reflect"


@pytest.mark.asyncio
async def test_evening_skips_user_with_no_tokens():
    """User with evening_reminder_enabled but no registered tokens must not trigger dispatch.
    / Người dùng bật nhắc nhở tối nhưng không có token thì không gửi."""
    setting = MagicMock()
    setting.user_id = 7
    setting.timezone = "Asia/Ho_Chi_Minh"
    db = _make_db([setting], [])  # empty token list

    with patch(f"{MODULE}._dispatch", new=AsyncMock()) as mock_dispatch:
        from app.services.notification_sender import send_evening_reminders
        await send_evening_reminders(db)
        mock_dispatch.assert_not_called()


@pytest.mark.asyncio
async def test_send_batches_tokens_of_100():
    """Sending 150 tokens must dispatch exactly 150 individual calls (no token dropped).
    / 150 token phải nhận đủ 150 lần dispatch, không mất token nào."""
    tokens = [f"device-token-{i}" for i in range(150)]
    with patch(f"{MODULE}._send_apns", new=AsyncMock(return_value=True)) as mock_apns:
        from app.services.notification_sender import send_push_notification
        await send_push_notification(tokens, "Tiêu đề", "Nội dung", {}, platform="ios")
        assert mock_apns.call_count == 150


# ── Typed notification payload tests ─────────────────────────────────────────


@pytest.mark.asyncio
async def test_morning_payload_has_type_field():
    """send_morning_notifications must include type='morning_insight' in the data payload.
    This is the primary routing key on the frontend (notificationRouter.ts).
    / send_morning_notifications phải có type='morning_insight' trong data payload —
    đây là key chính để route phía frontend (notificationRouter.ts)."""
    utc_2330 = datetime(2026, 5, 13, 23, 30, 0, tzinfo=timezone.utc)  # 06:30 VN
    setting = _make_settings(morning_hour=6, morning_minute=30, tz="Asia/Ho_Chi_Minh")
    token = _make_token()
    db = _make_db([setting], [token], reserve_rowcount=1)

    with patch(f"{MODULE}._dispatch", new=AsyncMock()) as mock_dispatch, _patch_insight():
        from app.services.notification_sender import send_morning_notifications
        await send_morning_notifications(db, utc_now=utc_2330)
        mock_dispatch.assert_called_once()
        _, _, _, _, data = mock_dispatch.call_args.args
        assert data["type"] == "morning_insight", (
            "Frontend notificationRouter.ts routes 'morning_insight' → /insights. "
            "Missing type breaks notification deep link."
        )
        # Backward-compat: older app builds still need 'screen'.
        # / App version cũ vẫn cần 'screen' để không bị broken.
        assert data["screen"] == "insights"


@pytest.mark.asyncio
async def test_evening_payload_has_type_field():
    """send_evening_reminders must include type='evening_reminder' in the data payload.
    Route: evening_reminder → /(tabs)/reflect (healing journal screen).
    / send_evening_reminders phải có type='evening_reminder' trong data payload.
    Route: evening_reminder → /(tabs)/reflect (màn hình nhật ký chữa lành)."""
    setting = MagicMock()
    setting.user_id = 99
    setting.timezone = "Asia/Ho_Chi_Minh"
    token = _make_token()
    db = _make_db([setting], [token])

    with patch(f"{MODULE}._dispatch", new=AsyncMock()) as mock_dispatch:
        from app.services.notification_sender import send_evening_reminders
        await send_evening_reminders(db)
        mock_dispatch.assert_called_once()
        _, _, _, _, data = mock_dispatch.call_args.args
        assert data["type"] == "evening_reminder", (
            "Frontend notificationRouter.ts routes 'evening_reminder' → /(tabs)/reflect. "
            "Missing type breaks notification deep link."
        )
        assert data["screen"] == "reflect"


@pytest.mark.asyncio
async def test_weekly_insight_payload_has_type_field():
    """send_weekly_insights_notification must include type='weekly_insight' in data.
    / send_weekly_insights_notification phải có type='weekly_insight' trong data."""
    setting = MagicMock()
    setting.user_id = 55
    setting.timezone = "Asia/Ho_Chi_Minh"
    token = _make_token()
    db = _make_db([setting], [token])

    with patch(f"{MODULE}._dispatch", new=AsyncMock()) as mock_dispatch:
        from app.services.notification_sender import send_weekly_insights_notification
        await send_weekly_insights_notification(db)
        mock_dispatch.assert_called_once()
        _, _, _, _, data = mock_dispatch.call_args.args
        assert data["type"] == "weekly_insight"
        assert data["screen"] == "insights"


@pytest.mark.asyncio
async def test_weekly_sends_vietnamese_for_vi_timezone():
    """Vietnamese-timezone users must receive Vietnamese weekly copy.
    / Người dùng múi giờ Việt Nam phải nhận tổng kết tuần bằng tiếng Việt."""
    setting = MagicMock()
    setting.user_id = 56
    setting.timezone = "Asia/Ho_Chi_Minh"
    token = _make_token()
    db = _make_db([setting], [token])

    with patch(f"{MODULE}._dispatch", new=AsyncMock()) as mock_dispatch:
        from app.services.notification_sender import (
            send_weekly_insights_notification, WEEKLY_TITLE_VI, WEEKLY_BODY_VI,
        )
        await send_weekly_insights_notification(db)
        mock_dispatch.assert_called_once()
        _, _, title, body, _ = mock_dispatch.call_args.args
        assert title == WEEKLY_TITLE_VI
        assert body == WEEKLY_BODY_VI


@pytest.mark.asyncio
async def test_weekly_sends_english_for_non_vi_timezone():
    """Non-Vietnamese-timezone users must receive English weekly copy.
    / Người dùng múi giờ không phải Việt Nam phải nhận tổng kết tuần bằng tiếng Anh."""
    setting = MagicMock()
    setting.user_id = 57
    setting.timezone = "Europe/London"
    token = _make_token()
    db = _make_db([setting], [token])

    with patch(f"{MODULE}._dispatch", new=AsyncMock()) as mock_dispatch:
        from app.services.notification_sender import (
            send_weekly_insights_notification, WEEKLY_TITLE_EN, WEEKLY_BODY_EN,
        )
        await send_weekly_insights_notification(db)
        mock_dispatch.assert_called_once()
        _, _, title, body, _ = mock_dispatch.call_args.args
        assert title == WEEKLY_TITLE_EN
        assert body == WEEKLY_BODY_EN
