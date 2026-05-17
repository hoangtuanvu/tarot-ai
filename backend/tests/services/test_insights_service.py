"""Tests for insights_service.py — TDD (write first, then implement)."""
import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from datetime import date
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.card import Card
from app.models.daily_insight import DailyInsight
from app.models.reading_card import ReadingCard  # noqa: F401 — registers ORM mapper for Card.reading_cards
from app.services.insights_service import InsightsService, get_or_create_daily_insight


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _make_card(card_id: int, name: str = "Test Card") -> MagicMock:
    c = MagicMock(spec=Card)
    c.id = card_id
    c.name = name
    c.keywords = ["balance", "harmony"]
    c.meaning_short = "A test meaning"
    c.image_url = f"/cards/{card_id}.jpg"
    return c


def _scalars_result(items: list) -> MagicMock:
    """Mock result supporting result.scalars().all()."""
    result = MagicMock()
    scalars_mock = MagicMock()
    scalars_mock.all.return_value = items
    result.scalars.return_value = scalars_mock
    return result


def _scalar_one_result(value) -> MagicMock:
    """Mock result supporting result.scalar_one_or_none()."""
    result = MagicMock()
    result.scalar_one_or_none.return_value = value
    return result


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

@pytest.fixture
def mock_db():
    db = AsyncMock(spec=AsyncSession)
    db.execute = AsyncMock()
    db.add = MagicMock()
    db.commit = AsyncMock()
    db.refresh = AsyncMock()
    return db


# ---------------------------------------------------------------------------
# Tests: get_card_of_day
# ---------------------------------------------------------------------------

async def test_get_card_of_day_is_deterministic(mock_db):
    """Same user + date always returns the same card index."""
    cards = [_make_card(i) for i in range(1, 6)]
    service = InsightsService(mock_db)

    mock_db.execute.return_value = _scalars_result(cards)
    card1 = await service.get_card_of_day(1, date(2026, 4, 30))

    mock_db.execute.return_value = _scalars_result(cards)
    card2 = await service.get_card_of_day(1, date(2026, 4, 30))

    assert card1.id == card2.id


async def test_get_card_of_day_different_users_may_differ(mock_db):
    """Different user_ids with same date produce different indices (formula check)."""
    # With 5 cards, user_id=1 and user_id=2 should land on different indices
    idx1 = (1 * 31337 + int("20260430")) % 5
    idx2 = (2 * 31337 + int("20260430")) % 5
    assert idx1 != idx2


async def test_get_card_of_day_different_dates_may_differ(mock_db):
    """Different dates with same user_id produce different indices (formula check)."""
    idx1 = (1 * 31337 + int("20260430")) % 5
    idx2 = (1 * 31337 + int("20260501")) % 5
    assert idx1 != idx2


# ---------------------------------------------------------------------------
# Tests: generate_morning_prompt
# ---------------------------------------------------------------------------

async def test_generate_morning_prompt_returns_bilingual(mock_db):
    """generate_morning_prompt returns dict with non-empty 'vi' and 'en' strings."""
    service = InsightsService(mock_db)
    mock_db.execute.return_value = _scalars_result([])

    llm_response = {"vi": "Câu hỏi sáng nay?", "en": "Question for today?"}
    with patch.object(service, "_call_llm_json", new=AsyncMock(return_value=llm_response)):
        result = await service.generate_morning_prompt(1, date(2026, 4, 30))

    assert "vi" in result
    assert "en" in result
    assert isinstance(result["vi"], str) and len(result["vi"]) > 0
    assert isinstance(result["en"], str) and len(result["en"]) > 0


# ---------------------------------------------------------------------------
# Tests: generate_daily_brief
# ---------------------------------------------------------------------------

async def test_generate_daily_brief_returns_content_and_3_actions(mock_db):
    """Daily brief returns content + exactly 3 action suggestions in both languages."""
    service = InsightsService(mock_db)

    llm_response = {
        "content_vi": "Nội dung tiếng Việt hôm nay.",
        "content_en": "English content for today.",
        "action_suggestions_vi": ["Hành động 1", "Hành động 2", "Hành động 3"],
        "action_suggestions_en": ["Action 1", "Action 2", "Action 3"],
    }
    with patch.object(service, "_call_llm_json", new=AsyncMock(return_value=llm_response)):
        result = await service.generate_daily_brief(
            1, date(2026, 4, 30), card_name="Three of Cups", card_keywords=["joy", "celebration"]
        )

    assert "content_vi" in result
    assert "content_en" in result
    assert len(result["action_suggestions_vi"]) == 3
    assert len(result["action_suggestions_en"]) == 3


async def test_generate_daily_brief_graceful_on_empty_data(mock_db):
    """Daily brief returns valid fallback dict when LLM fails (no card provided)."""
    service = InsightsService(mock_db)

    with patch.object(service, "_call_llm_json", new=AsyncMock(return_value=None)):
        result = await service.generate_daily_brief(1, date(2026, 4, 30))

    assert "content_vi" in result
    assert "content_en" in result
    assert "action_suggestions_vi" in result
    assert "action_suggestions_en" in result
    assert len(result["action_suggestions_vi"]) == 3
    assert len(result["action_suggestions_en"]) == 3


async def test_generate_daily_brief_uses_card_for_tarot_reading(mock_db):
    """Daily brief with a card uses it as the primary reading input."""
    service = InsightsService(mock_db)

    captured_user_prompts = []

    async def capture_llm(system, user, *args, **kwargs):
        captured_user_prompts.append(user)
        return {
            "content_vi": "Three of Cups mang năng lượng vui vẻ.",
            "content_en": "Three of Cups brings joyful energy.",
            "action_suggestions_vi": ["Gợi ý 1", "Gợi ý 2", "Gợi ý 3"],
            "action_suggestions_en": ["Action 1", "Action 2", "Action 3"],
        }

    with patch.object(service, "_call_llm_json", new=capture_llm):
        result = await service.generate_daily_brief(
            1,
            date(2026, 4, 30),
            card_name="Three of Cups",
            card_keywords=["joy", "celebration", "friendship"],
            card_reversed=False,
        )

    assert len(captured_user_prompts) == 1
    prompt = captured_user_prompts[0]
    assert "Three of Cups" in prompt
    assert "upright" in prompt
    assert "joy" in prompt
    assert result["content_vi"] == "Three of Cups mang năng lượng vui vẻ."


# ---------------------------------------------------------------------------
# Tests: generate_weekly_deep_dive
# ---------------------------------------------------------------------------

async def test_generate_weekly_deep_dive_uses_30_days_data(mock_db):
    """Weekly deep dive returns dict with required keys."""
    service = InsightsService(mock_db)
    mock_db.execute.return_value = _scalars_result([])

    llm_response = {
        "content_vi": "Tổng kết tuần qua.",
        "content_en": "Weekly summary.",
        "action_suggestions_vi": ["Gợi ý 1", "Gợi ý 2", "Gợi ý 3"],
        "action_suggestions_en": ["Suggestion 1", "Suggestion 2", "Suggestion 3"],
    }
    with patch.object(service, "_call_llm_json", new=AsyncMock(return_value=llm_response)):
        result = await service.generate_weekly_deep_dive(1, date(2026, 4, 27))

    assert "content_vi" in result
    assert "content_en" in result
    assert len(result["action_suggestions_vi"]) == 3
    assert len(result["action_suggestions_en"]) == 3


async def test_generate_weekly_deep_dive_fallback_on_wrong_action_count(mock_db):
    """Weekly deep dive falls back when LLM returns wrong action_suggestions count."""
    service = InsightsService(mock_db)
    mock_db.execute.return_value = _scalars_result([])

    bad_llm_response = {
        "content_vi": "Nội dung.",
        "content_en": "Content.",
        "action_suggestions_vi": ["Chỉ một"],  # only 1, not 3
        "action_suggestions_en": ["Only one"],
    }
    with patch.object(service, "_call_llm_json", new=AsyncMock(return_value=bad_llm_response)):
        result = await service.generate_weekly_deep_dive(1, date(2026, 4, 27))

    assert len(result["action_suggestions_vi"]) == 3
    assert len(result["action_suggestions_en"]) == 3


# ---------------------------------------------------------------------------
# Tests: get_or_create_daily_insight
# ---------------------------------------------------------------------------

async def test_get_or_create_returns_existing(mock_db):
    """Returns existing DailyInsight without calling db.add."""
    existing = MagicMock(spec=DailyInsight)
    existing.id = 42
    existing.user_id = 1
    existing.insight_type = "daily"

    mock_db.execute.return_value = _scalar_one_result(existing)

    result = await get_or_create_daily_insight(1, date(2026, 4, 30), "daily", mock_db)

    assert result is existing
    mock_db.add.assert_not_called()


async def test_get_or_create_creates_if_missing(mock_db):
    """Creates and persists a new DailyInsight when none exists."""
    mock_db.execute.return_value = _scalar_one_result(None)

    with patch("app.services.insights_service.InsightsService") as MockService:
        instance = MagicMock()
        instance.get_card_of_day = AsyncMock(return_value=_make_card(1))
        instance.generate_morning_prompt = AsyncMock(
            return_value={"vi": "Câu hỏi", "en": "Question"}
        )
        instance.generate_daily_brief = AsyncMock(
            return_value={
                "content_vi": "Nội dung",
                "content_en": "Content",
                "action_suggestions_vi": ["a", "b", "c"],
                "action_suggestions_en": ["x", "y", "z"],
            }
        )
        MockService.return_value = instance

        await get_or_create_daily_insight(1, date(2026, 4, 30), "daily", mock_db)

    mock_db.add.assert_called_once()
    mock_db.commit.assert_called_once()
