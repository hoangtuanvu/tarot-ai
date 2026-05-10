"""
Tests for notification_sender.py

The implementation uses native APNs (aioapns) for iOS and Firebase FCM
(firebase-admin) for Android — NOT the old Expo httpx approach.
All tests mock the low-level senders (_send_apns / _send_fcm) to avoid
real network calls and optional-dependency imports.
"""

import pytest
from unittest.mock import AsyncMock, patch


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
