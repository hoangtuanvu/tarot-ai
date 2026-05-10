"""Tests for AgentService.suggest_personalized_questions()."""
import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from sqlalchemy.ext.asyncio import AsyncSession

from app.services.agent_service import AgentService


# ── Helpers ──────────────────────────────────────────────────────────────────

def _scalars_result(items: list) -> MagicMock:
    """Mock SQLAlchemy result supporting .scalars().all()."""
    result = MagicMock()
    scalars_mock = MagicMock()
    scalars_mock.all.return_value = items
    result.scalars.return_value = scalars_mock
    return result


def _rows_result(rows: list) -> MagicMock:
    """Mock SQLAlchemy result supporting .all()."""
    result = MagicMock()
    result.all.return_value = rows
    return result


def _make_row(**kwargs):
    """Lightweight row mock with attribute access."""
    row = MagicMock()
    for k, v in kwargs.items():
        setattr(row, k, v)
    return row


@pytest.fixture
def mock_db():
    db = AsyncMock(spec=AsyncSession)
    db.execute = AsyncMock()
    return db


# ── Tests ─────────────────────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_returns_3_personalized_questions_when_history_exists(mock_db):
    """When user has reading + journal history, LLM returns 3 personalized questions."""
    service = AgentService()

    # Simulate 3 DB calls (readings, journals, reading IDs, cards)
    mock_db.execute.side_effect = [
        _rows_result([_make_row(question="What is holding me back?")]),   # recent reading questions
        _rows_result([_make_row(emotion_label="anxious"), _make_row(emotion_label="hopeful")]),  # emotions
        _rows_result([_make_row(id=1), _make_row(id=2)]),                 # reading IDs for cards
        _rows_result([_make_row(name="The Moon"), _make_row(name="The Moon"), _make_row(name="The Star")]),  # cards
    ]

    llm_response = {
        "questions": [
            "What fears does The Moon want me to confront?",
            "How can I channel my anxiety into hopeful action?",
            "What new path is The Star illuminating for me?",
        ]
    }

    with patch.object(service, "_call_llm_json", return_value=llm_response):
        result = await service.suggest_personalized_questions(mock_db, user_id=1, lang="en")

    assert len(result["questions"]) == 3
    assert result["is_personalized"] is True


@pytest.mark.asyncio
async def test_returns_3_generic_questions_when_no_history(mock_db):
    """New users with no readings or journal entries get generic fallback questions."""
    service = AgentService()

    # All DB queries return empty
    mock_db.execute.side_effect = [
        _rows_result([]),  # no reading questions
        _rows_result([]),  # no emotions
        _rows_result([]),  # no reading IDs
    ]

    result = await service.suggest_personalized_questions(mock_db, user_id=999, lang="en")

    assert len(result["questions"]) == 3
    assert result["is_personalized"] is False


@pytest.mark.asyncio
async def test_returns_vietnamese_generics_when_lang_vi_no_history(mock_db):
    """Generic fallback questions use Vietnamese when lang='vi'."""
    service = AgentService()

    mock_db.execute.side_effect = [
        _rows_result([]),
        _rows_result([]),
        _rows_result([]),
    ]

    result = await service.suggest_personalized_questions(mock_db, user_id=999, lang="vi")

    assert result["is_personalized"] is False
    # All fallback questions should be non-empty strings
    assert all(isinstance(q, str) and len(q) > 0 for q in result["questions"])
    # At least one question contains Vietnamese characters
    combined = " ".join(result["questions"])
    has_vi = any(c in combined for c in "àáâãèéêìíòóôõùúýăđơư")
    assert has_vi, "Expected Vietnamese text in generic VI questions"


@pytest.mark.asyncio
async def test_falls_back_on_llm_failure(mock_db):
    """When LLM call fails, returns 3 generic questions without raising."""
    service = AgentService()

    mock_db.execute.side_effect = [
        _rows_result([_make_row(question="Am I on the right path?")]),
        _rows_result([_make_row(emotion_label="curious")]),
        _rows_result([_make_row(id=10)]),
        _rows_result([_make_row(name="The Fool")]),
    ]

    with patch.object(service, "_call_llm_json", return_value=None):
        result = await service.suggest_personalized_questions(mock_db, user_id=5, lang="en")

    assert len(result["questions"]) == 3
    assert result["is_personalized"] is False


@pytest.mark.asyncio
async def test_falls_back_on_llm_malformed_response(mock_db):
    """When LLM returns malformed JSON, returns 3 generic questions without raising."""
    service = AgentService()

    mock_db.execute.side_effect = [
        _rows_result([_make_row(question="What should I focus on?")]),
        _rows_result([_make_row(emotion_label="calm")]),
        _rows_result([_make_row(id=7)]),
        _rows_result([]),
    ]

    # Missing 'questions' key
    with patch.object(service, "_call_llm_json", return_value={"result": "ok"}):
        result = await service.suggest_personalized_questions(mock_db, user_id=3, lang="en")

    assert len(result["questions"]) == 3
    assert result["is_personalized"] is False


@pytest.mark.asyncio
async def test_falls_back_on_db_exception(mock_db):
    """When the DB query throws, returns 3 generic questions without raising."""
    service = AgentService()

    mock_db.execute.side_effect = RuntimeError("connection lost")

    result = await service.suggest_personalized_questions(mock_db, user_id=2, lang="en")

    assert len(result["questions"]) == 3
    assert result["is_personalized"] is False
