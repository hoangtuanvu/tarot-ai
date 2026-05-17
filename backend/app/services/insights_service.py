"""AI-powered cross-feature insights engine.

Generates daily cards, morning prompts, daily briefs, and weekly deep-dives
by combining journal, gratitude, and tarot reading data through GPT-4.
"""

import json
import asyncio
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
from typing import Optional

from loguru import logger
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

try:
    from openai import OpenAI
except Exception:  # pragma: no cover
    OpenAI = None

from app.core.config import settings
from app.models.card import Card
from app.models.daily_insight import DailyInsight
from app.models.gratitude import GratitudeEntry
from app.models.journal import JournalEntry
from app.models.reading import Reading

# ---------------------------------------------------------------------------
# Fallback constants
# ---------------------------------------------------------------------------

FALLBACK_PROMPT = {
    "vi": "Hôm nay bạn muốn mang đến điều gì tốt đẹp cho thế giới?",
    "en": "What good thing do you want to bring into the world today?",
}

FALLBACK_BRIEF = {
    "content_vi": "Hãy tiếp tục hành trình chữa lành của bạn. Mỗi bước nhỏ đều có ý nghĩa.",
    "content_en": "Continue your healing journey. Every small step matters.",
    "action_suggestions_vi": [
        "Dành 5 phút thở sâu",
        "Ghi lại một điều bạn biết ơn",
        "Đọc một bài viết chữa lành",
    ],
    "action_suggestions_en": [
        "Take 5 minutes to breathe deeply",
        "Write down one thing you're grateful for",
        "Read a healing article",
    ],
}

# ---------------------------------------------------------------------------
# Prompt templates
# ---------------------------------------------------------------------------

MORNING_PROMPT_SYSTEM = """You are a compassionate mindfulness coach.
Generate a single reflective morning prompt for a user based on their recent emotional patterns.
Respond ONLY with valid JSON: {"vi": "...", "en": "..."}
Rules:
- "vi" field: write the question in Vietnamese (tiếng Việt)
- "en" field: write the question in English
- Each should be exactly 1 warm, introspective sentence (a question)
- Do NOT use Indonesian, Malay, or any other language"""

DAILY_BRIEF_SYSTEM = """You are an experienced, warm tarot reader giving a daily card reading.
The user has drawn their card of the day. Interpret it as a professional tarot reader would — insightful, specific to this card, and grounded in today's energy.
Respond ONLY with valid JSON in this exact format:
{"content_vi": "...", "content_en": "...", "action_suggestions_vi": ["...", "...", "..."], "action_suggestions_en": ["...", "...", "..."]}
Rules:
- content_vi: Vietnamese (tiếng Việt), 2-3 sentences interpreting this specific card's energy and message for today
- content_en: English, 2-3 sentences with the same meaning and depth
- Keep tarot card names in their original English throughout — do NOT translate them (write 'Three of Cups', not 'Ba Cốc'; write 'The Moon', not 'Mặt Trăng')
- action_suggestions_vi: exactly 3 short, practical, card-inspired suggestions in Vietnamese
- action_suggestions_en: exactly 3 short, practical, card-inspired suggestions in English
- Tone: compassionate professional tarot reader — warm, specific to this card, never generic
- Connect the card's core symbolism directly to real daily situations
- Do NOT use Indonesian, Malay, or any other language"""

DAILY_BRIEF_USER = """Daily tarot card draw:

Card: {card_name} ({orientation_vi} / {orientation_en})
Card keywords: {card_keywords}

As a professional tarot reader, interpret what {card_name} ({orientation_en}) brings as energy for today. What does this card reveal about today's potential, challenges, or opportunities? Give 3 practical actions inspired by this card."""

WEEKLY_DEEP_DIVE_SYSTEM = """You are a compassionate wellness AI providing weekly pattern analysis.
Respond ONLY with valid JSON in this exact format:
{"content_vi": "...", "content_en": "...", "action_suggestions_vi": ["...", "...", "..."], "action_suggestions_en": ["...", "...", "..."]}
Rules:
- "content_vi" and "action_suggestions_vi": write in Vietnamese (tiếng Việt)
- "content_en" and "action_suggestions_en": write in English
- content: 2-3 sentences summarising 30-day patterns
- action_suggestions: exactly 3 items per language
- Do NOT use Indonesian, Malay, or any other language"""

WEEKLY_DEEP_DIVE_USER = """30-day wellness patterns for a user (ending {week_start}):

Top emotions: {emotions}
Gratitude themes: {gratitude}
Tarot cards drawn: {tarot}

Provide a meaningful weekly deep-dive insight with 3 actionable suggestions in both Vietnamese and English."""


# ---------------------------------------------------------------------------
# Language validation helpers
# ---------------------------------------------------------------------------

# Common Indonesian/Malay words that should never appear in Vietnamese content.
# This guards against the LLM confusing Vietnamese with Indonesian/Malay.
_INDONESIAN_MARKERS = (
    "hari ini",
    "apakah",
    "bagaimana",
    "yang ",
    "untuk ",
    "dengan ",
    "anda ",
    "diri ",
    "kita ",
    "dalam ",
    "perasaan",
    "sekarang",
)


def _looks_indonesian(text: str) -> bool:
    """Return True if *text* looks like Indonesian/Malay rather than Vietnamese."""
    lower = text.lower()
    hits = sum(1 for marker in _INDONESIAN_MARKERS if marker in lower)
    return hits >= 2  # two or more markers → almost certainly wrong language


class InsightsService:
    """AI-powered cross-feature insights engine."""

    def __init__(self, db: AsyncSession):
        self.db = db
        self._model = settings.OPENAI_MODEL
        # LLM calls are blocking (sync OpenAI SDK). Each call is 1-3s, so a
        # pool of 3 saturates quickly under concurrent /insights/* requests.
        # 16 gives ~5x headroom while staying well below uvicorn worker limits.
        self._executor = ThreadPoolExecutor(
            max_workers=16, thread_name_prefix="insights-llm"
        )
        api_key = settings.OPENAI_API_KEY

        self._client = None
        if api_key and OpenAI is not None:
            try:
                self._client = OpenAI(api_key=api_key)
            except Exception:
                logger.warning("Failed to initialize OpenAI client for InsightsService")

    # -----------------------------------------------------------------------
    # LLM helpers
    # -----------------------------------------------------------------------

    def _call_llm_json_sync(
        self, system: str, user: str, max_tokens: int = 600, temp: float = 0.3
    ) -> Optional[dict]:
        """Synchronous LLM call; returns parsed JSON dict or None on failure."""
        if not self._client:
            return None
        try:
            resp = self._client.chat.completions.create(
                model=self._model,
                temperature=temp,
                messages=[
                    {"role": "system", "content": system},
                    {"role": "user", "content": user},
                ],
                max_tokens=max_tokens,
            )
            content = (resp.choices[0].message.content or "").strip()
            return json.loads(content)
        except Exception as e:
            logger.warning(f"LLM call failed: {e}")
            return None

    async def _call_llm_json(
        self, system: str, user: str, max_tokens: int = 600, temp: float = 0.3
    ) -> Optional[dict]:
        """Async wrapper around _call_llm_json_sync using thread executor."""
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(
            self._executor, self._call_llm_json_sync, system, user, max_tokens, temp
        )

    # -----------------------------------------------------------------------
    # Card of Day
    # -----------------------------------------------------------------------

    async def get_card_of_day(self, user_id: int, date_obj: date) -> Optional[Card]:
        """Deterministic card selection: same user + date always returns same card."""
        result = await self.db.execute(select(Card).order_by(Card.id))
        cards = result.scalars().all()
        if not cards:
            return None
        date_int = int(date_obj.isoformat().replace("-", ""))
        idx = (user_id * 31337 + date_int) % len(cards)
        return cards[idx]

    # -----------------------------------------------------------------------
    # Morning Prompt
    # -----------------------------------------------------------------------

    async def generate_morning_prompt(self, user_id: int, date_obj: date) -> dict:
        """Generate bilingual morning reflection prompt based on recent emotional data."""
        # Fetch last 3 journal emotion_labels
        r1 = await self.db.execute(
            select(JournalEntry.emotion_label)
            .where(JournalEntry.user_id == user_id)
            .order_by(JournalEntry.timestamp.desc())
            .limit(3)
        )
        emotions = r1.scalars().all()

        # Fetch last 1 gratitude mood_tag
        r2 = await self.db.execute(
            select(GratitudeEntry.mood_tag)
            .where(GratitudeEntry.user_id == user_id)
            .order_by(GratitudeEntry.timestamp.desc())
            .limit(1)
        )
        mood_tags = r2.scalars().all()

        emotions_str = ", ".join(emotions) if emotions else "none"
        mood_str = ", ".join(t for t in mood_tags if t) if mood_tags else "none"
        user_content = f"Recent emotions: {emotions_str}\nRecent mood: {mood_str}"

        llm_result = await self._call_llm_json(
            MORNING_PROMPT_SYSTEM, user_content, max_tokens=200, temp=0.5
        )

        if (
            llm_result
            and isinstance(llm_result.get("vi"), str)
            and isinstance(llm_result.get("en"), str)
            and llm_result["vi"]
            and llm_result["en"]
            and not _looks_indonesian(llm_result["vi"])
        ):
            return llm_result

        if llm_result:
            logger.warning(
                "Morning prompt vi field looks wrong-language, using fallback. "
                f"Got: {llm_result.get('vi', '')!r}"
            )
        return dict(FALLBACK_PROMPT)

    # -----------------------------------------------------------------------
    # Daily Brief — private data fetchers
    # -----------------------------------------------------------------------

    async def _fetch_today_journal(
        self, user_id: int, date_obj: date, tz_name: Optional[str] = None
    ) -> list:
        from app.core.user_time import user_day_bounds_utc
        start, end = user_day_bounds_utc(date_obj, tz_name)
        result = await self.db.execute(
            select(JournalEntry.emotion_label).where(
                JournalEntry.user_id == user_id,
                JournalEntry.timestamp >= start,
                JournalEntry.timestamp < end,
            )
        )
        return result.scalars().all()

    async def _fetch_today_gratitude(self, user_id: int, date_obj: date) -> list:
        result = await self.db.execute(
            select(GratitudeEntry.gratitude_text).where(
                GratitudeEntry.user_id == user_id,
                GratitudeEntry.date == date_obj,
            )
        )
        return result.scalars().all()

    async def _fetch_today_readings(
        self, user_id: int, date_obj: date, tz_name: Optional[str] = None
    ) -> list:
        from app.core.user_time import user_day_bounds_utc
        start, end = user_day_bounds_utc(date_obj, tz_name)
        result = await self.db.execute(
            select(Reading.question).where(
                Reading.user_id == user_id,
                Reading.created_at >= start,
                Reading.created_at < end,
            )
        )
        return result.scalars().all()

    # -----------------------------------------------------------------------
    # Daily Brief
    # -----------------------------------------------------------------------

    async def generate_daily_brief(
        self,
        user_id: int,
        date_obj: date,
        tz_name: Optional[str] = None,
        card_name: Optional[str] = None,
        card_keywords: Optional[list] = None,
        card_reversed: bool = False,
    ) -> dict:
        """Generate daily tarot card reading with 3 card-inspired action suggestions in VI + EN.

        When card_name is provided (normal flow), generates a proper tarot reading
        for that specific card. Falls back to generic wellness brief if no card is available.
        """
        try:
            orientation_en = "reversed" if card_reversed else "upright"
            orientation_vi = "ngược" if card_reversed else "xuôi"
            keywords_str = ", ".join(card_keywords or []) or "none"

            if card_name:
                user_prompt = DAILY_BRIEF_USER.format(
                    card_name=card_name,
                    orientation_en=orientation_en,
                    orientation_vi=orientation_vi,
                    card_keywords=keywords_str,
                )
            else:
                # No card available (empty deck) — generic fallback prompt
                user_prompt = (
                    "Generate a short daily wellness insight in both Vietnamese and English "
                    "with 3 practical action suggestions per language."
                )

            llm_result = await self._call_llm_json(
                DAILY_BRIEF_SYSTEM, user_prompt, max_tokens=600
            )

            if (
                llm_result
                and isinstance(llm_result.get("content_vi"), str)
                and isinstance(llm_result.get("content_en"), str)
                and isinstance(llm_result.get("action_suggestions_vi"), list)
                and len(llm_result["action_suggestions_vi"]) == 3
                and isinstance(llm_result.get("action_suggestions_en"), list)
                and len(llm_result["action_suggestions_en"]) == 3
                and not _looks_indonesian(llm_result["content_vi"])
            ):
                return llm_result

        except Exception as e:
            logger.warning(f"Daily brief generation failed: {e}")

        return dict(FALLBACK_BRIEF)

    # -----------------------------------------------------------------------
    # Weekly Deep Dive
    # -----------------------------------------------------------------------

    async def generate_weekly_deep_dive(self, user_id: int, week_start: date) -> dict:
        """Generate 30-day pattern analysis with action suggestions in VI + EN."""
        try:
            window_start = week_start - timedelta(days=29)  # inclusive 30-day window
            start_dt = datetime(window_start.year, window_start.month, window_start.day)
            end_dt = datetime(
                week_start.year, week_start.month, week_start.day
            ) + timedelta(days=1)

            r1 = await self.db.execute(
                select(JournalEntry.emotion_label).where(
                    JournalEntry.user_id == user_id,
                    JournalEntry.timestamp >= start_dt,
                    JournalEntry.timestamp < end_dt,
                )
            )
            emotions = r1.scalars().all()

            r2 = await self.db.execute(
                select(GratitudeEntry.mood_tag).where(
                    GratitudeEntry.user_id == user_id,
                    GratitudeEntry.date >= window_start,
                    GratitudeEntry.date <= week_start,
                )
            )
            mood_tags = r2.scalars().all()

            r3 = await self.db.execute(
                select(Reading.question).where(
                    Reading.user_id == user_id,
                    Reading.created_at >= start_dt,
                    Reading.created_at < end_dt,
                )
            )
            tarot_readings = r3.scalars().all()

            top_emotions = [e for e, _ in Counter(emotions).most_common(3)]
            top_moods = [m for m, _ in Counter(mood_tags).most_common(3) if m]

            emotions_str = ", ".join(top_emotions) if top_emotions else "none recorded"
            gratitude_str = ", ".join(top_moods) if top_moods else "none recorded"
            tarot_str = (
                ", ".join(q for q in tarot_readings[:3] if q)
                if tarot_readings
                else "none recorded"
            )

            user_prompt = WEEKLY_DEEP_DIVE_USER.format(
                week_start=week_start.isoformat(),
                emotions=emotions_str,
                gratitude=gratitude_str,
                tarot=tarot_str,
            )

            llm_result = await self._call_llm_json(
                WEEKLY_DEEP_DIVE_SYSTEM, user_prompt, max_tokens=700
            )

            if (
                llm_result
                and isinstance(llm_result.get("content_vi"), str)
                and isinstance(llm_result.get("content_en"), str)
                and isinstance(llm_result.get("action_suggestions_vi"), list)
                and len(llm_result["action_suggestions_vi"]) == 3
                and isinstance(llm_result.get("action_suggestions_en"), list)
                and len(llm_result["action_suggestions_en"]) == 3
                and not _looks_indonesian(llm_result["content_vi"])
            ):
                return llm_result

        except Exception as e:
            logger.warning(f"Weekly deep dive generation failed: {e}")

        return dict(FALLBACK_BRIEF)


# ---------------------------------------------------------------------------
# Module-level function
# ---------------------------------------------------------------------------


async def get_or_create_daily_insight(
    user_id: int,
    date_obj: date,
    insight_type: str,
    db: AsyncSession,
    force_regenerate: bool = False,
    tz_name: Optional[str] = None,
) -> DailyInsight:
    """Fetch existing DailyInsight or generate and persist a new one.

    When ``force_regenerate=True`` (e.g. after the user completes all 3 journey
    steps) the AI content is re-generated with fresh data and the existing row
    is updated in-place so the primary key / relationships stay stable.
    """
    result = await db.execute(
        select(DailyInsight).where(
            DailyInsight.user_id == user_id,
            DailyInsight.date == date_obj,
            DailyInsight.insight_type == insight_type,
        )
    )
    existing = result.scalar_one_or_none()
    if existing and not force_regenerate:
        return existing

    service = InsightsService(db)

    # Step 1: Fetch card first — it's the primary input for the daily brief
    card = await service.get_card_of_day(user_id, date_obj)

    # Extract card keywords for the LLM prompt
    card_keywords: list = []
    if card:
        kw = getattr(card, 'keywords', []) or []
        if isinstance(kw, str):
            try:
                card_keywords = json.loads(kw)
            except Exception:
                card_keywords = []
        else:
            card_keywords = list(kw)
        card_keywords = card_keywords[:5]

    # Step 2: Parallelise morning prompt + card-focused daily brief
    morning_prompt, daily_brief = await asyncio.gather(
        service.generate_morning_prompt(user_id, date_obj),
        service.generate_daily_brief(
            user_id, date_obj, tz_name,
            card_name=card.name if card else None,
            card_keywords=card_keywords,
            card_reversed=False,
        ),
    )

    if existing:
        # Update in-place so the row id and relationships are preserved
        existing.content_vi = daily_brief.get("content_vi")
        existing.content_en = daily_brief.get("content_en")
        existing.action_suggestions_vi = daily_brief.get("action_suggestions_vi")
        existing.action_suggestions_en = daily_brief.get("action_suggestions_en")
        existing.morning_prompt_vi = morning_prompt.get("vi")
        existing.morning_prompt_en = morning_prompt.get("en")
        existing.card_of_day_id = card.id if card else None
        await db.commit()
        await db.refresh(existing)
        return existing

    new_insight = DailyInsight(
        user_id=user_id,
        date=date_obj,
        insight_type=insight_type,
        content_vi=daily_brief.get("content_vi"),
        content_en=daily_brief.get("content_en"),
        action_suggestions_vi=daily_brief.get("action_suggestions_vi"),
        action_suggestions_en=daily_brief.get("action_suggestions_en"),
        card_of_day_id=card.id if card else None,
        morning_prompt_vi=morning_prompt.get("vi"),
        morning_prompt_en=morning_prompt.get("en"),
    )

    db.add(new_insight)
    await db.commit()
    await db.refresh(new_insight)

    return new_insight
