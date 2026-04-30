import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from sqlalchemy.ext.asyncio import AsyncSession


@pytest.fixture
def mock_db():
    db = AsyncMock(spec=AsyncSession)
    db.execute = AsyncMock()
    return db


@pytest.mark.asyncio
async def test_send_batches_tokens_of_100(mock_db):
    tokens = [f"ExponentPushToken[{i}]" for i in range(150)]
    with patch("httpx.AsyncClient") as mock_client_class:
        mock_client = AsyncMock()
        mock_client.__aenter__ = AsyncMock(return_value=mock_client)
        mock_client.__aexit__ = AsyncMock(return_value=False)
        mock_client.post = AsyncMock(return_value=MagicMock(
            status_code=200,
            json=MagicMock(return_value={"data": [{"status": "ok"}] * 100})
        ))
        mock_client_class.return_value = mock_client
        from app.services.notification_sender import send_push_notification
        await send_push_notification(tokens, "Title", "Body", {})
        assert mock_client.post.call_count == 2


@pytest.mark.asyncio
async def test_send_skips_empty_token_list(mock_db):
    with patch("httpx.AsyncClient") as mock_client_class:
        from app.services.notification_sender import send_push_notification
        await send_push_notification([], "Title", "Body", {})
        mock_client_class.assert_not_called()


@pytest.mark.asyncio
async def test_send_handles_partial_expo_error(mock_db):
    tokens = ["ExponentPushToken[abc]"]
    with patch("httpx.AsyncClient") as mock_client_class:
        mock_client = AsyncMock()
        mock_client.__aenter__ = AsyncMock(return_value=mock_client)
        mock_client.__aexit__ = AsyncMock(return_value=False)
        mock_client.post = AsyncMock(return_value=MagicMock(
            status_code=200,
            json=MagicMock(return_value={"data": [{"status": "error", "message": "Token not found"}]})
        ))
        mock_client_class.return_value = mock_client
        from app.services.notification_sender import send_push_notification
        # Must not raise
        await send_push_notification(tokens, "Title", "Body", {})


def test_morning_payload_includes_screen_data():
    from app.services.notification_sender import _build_morning_message
    msg = _build_morning_message("ExponentPushToken[test]", "The Moon", False)
    assert msg["data"]["screen"] == "insights"


def test_evening_payload_specifies_missing_steps():
    from app.services.notification_sender import _build_evening_message
    msg = _build_evening_message("ExponentPushToken[test]", ["journal", "gratitude"])
    assert msg["data"]["screen"] in ("journal", "tarot", "gratitude", "home")
    assert len(msg["body"]) > 0
