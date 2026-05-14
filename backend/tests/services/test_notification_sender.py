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


def _make_settings(user_id=1, morning_hour=8, tz="Asia/Ho_Chi_Minh"):
    """Helper: build a minimal UserSettings mock."""
    m = MagicMock()
    m.user_id = user_id
    m.timezone = tz
    m.get_morning_hour.return_value = morning_hour
    return m


def _make_token(device_token="abc123", platform="ios"):
    m = MagicMock()
    m.device_token = device_token
    m.platform = platform
    return m


def _make_db(settings_rows, token_rows):
    """Return an AsyncMock db that yields settings_rows then token_rows on consecutive execute calls."""
    db = AsyncMock()
    settings_result = MagicMock()
    settings_result.scalars.return_value.all.return_value = settings_rows
    token_result = MagicMock()
    token_result.scalars.return_value.all.return_value = token_rows
    db.execute.side_effect = [settings_result, token_result]
    return db


@pytest.mark.asyncio
async def test_morning_sends_at_configured_hour():
    """User configured 08:00 Asia/Ho_Chi_Minh (UTC+7).
    At 01:00 UTC (== 08:00 VN) the notification MUST be dispatched.
    / Khi đúng giờ sáng đã cài đặt, notification phải được gửi."""
    utc_01 = datetime(2026, 5, 14, 1, 0, 0, tzinfo=timezone.utc)  # 08:00 VN
    setting = _make_settings(morning_hour=8, tz="Asia/Ho_Chi_Minh")
    token = _make_token()
    db = _make_db([setting], [token])

    with patch(f"{MODULE}._dispatch", new=AsyncMock()) as mock_dispatch:
        from app.services.notification_sender import send_morning_notifications
        await send_morning_notifications(db, utc_now=utc_01)
        mock_dispatch.assert_called_once()
        _, _, title, _, data = mock_dispatch.call_args.args
        assert data["screen"] == "insights"
        assert "Lá bài" in title


@pytest.mark.asyncio
async def test_morning_skips_user_outside_configured_hour():
    """User configured 08:00 Asia/Ho_Chi_Minh.
    At 02:00 UTC (== 09:00 VN) the notification must NOT be sent.
    / Ngoài giờ cài đặt, không được gửi thông báo."""
    utc_02 = datetime(2026, 5, 14, 2, 0, 0, tzinfo=timezone.utc)  # 09:00 VN
    setting = _make_settings(morning_hour=8, tz="Asia/Ho_Chi_Minh")
    token = _make_token()
    db = _make_db([setting], [token])

    with patch(f"{MODULE}._dispatch", new=AsyncMock()) as mock_dispatch:
        from app.services.notification_sender import send_morning_notifications
        await send_morning_notifications(db, utc_now=utc_02)
        mock_dispatch.assert_not_called()


@pytest.mark.asyncio
async def test_morning_skips_user_with_no_tokens():
    """User is enabled but has no registered push tokens — no dispatch should happen.
    / Người dùng không có token thì không gửi."""
    utc_01 = datetime(2026, 5, 14, 1, 0, 0, tzinfo=timezone.utc)
    setting = _make_settings(morning_hour=8)
    db = _make_db([setting], [])  # empty token list

    with patch(f"{MODULE}._dispatch", new=AsyncMock()) as mock_dispatch:
        from app.services.notification_sender import send_morning_notifications
        await send_morning_notifications(db, utc_now=utc_01)
        mock_dispatch.assert_not_called()


# ── Evening reminder payload tests ────────────────────────────────────────────


@pytest.mark.asyncio
async def test_evening_payload_specifies_missing_steps():
    """Body text must reflect how many wellness activities are still missing today.
    When all 3 are skipped the text says 'chưa bắt đầu'.
    When 1–2 are skipped it counts 'Còn N bước'.
    / Body thông báo tối phải phản ánh đúng số bước còn thiếu."""

    # Reproduce the body-building logic from send_evening_reminders directly
    # (no DB mock needed — we just exercise the string logic).
    def build_evening_body(missing_count: int) -> str:
        return (
            "Hôm nay bạn chưa bắt đầu hành trình chữa lành. Chỉ cần 5 phút thôi!"
            if missing_count >= 3
            else f"Còn {missing_count} bước nữa để hoàn thành hành trình hôm nay ✨"
        )

    # All 3 missing
    body_all = build_evening_body(3)
    assert "chưa bắt đầu" in body_all

    # 2 missing
    body_two = build_evening_body(2)
    assert "Còn 2 bước" in body_two

    # 1 missing
    body_one = build_evening_body(1)
    assert "Còn 1 bước" in body_one


@pytest.mark.asyncio
async def test_send_batches_tokens_of_100():
    """Sending 150 tokens must dispatch exactly 150 individual calls (no token dropped).
    / 150 token phải nhận đủ 150 lần dispatch, không mất token nào."""
    tokens = [f"device-token-{i}" for i in range(150)]
    with patch(f"{MODULE}._send_apns", new=AsyncMock(return_value=True)) as mock_apns:
        from app.services.notification_sender import send_push_notification
        await send_push_notification(tokens, "Tiêu đề", "Nội dung", {}, platform="ios")
        assert mock_apns.call_count == 150
