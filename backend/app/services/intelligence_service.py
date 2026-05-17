"""Intelligence service — cross-feature synthesis for the /intelligence endpoints."""

import asyncio
import json
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
from typing import Optional, List

from loguru import logger
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

try:
    from openai import OpenAI
except Exception:  # pragma: no cover
    OpenAI = None

from app.core.config import settings
from app.core.user_time import user_day_bounds_utc
from app.schemas.intelligence import (
    CardOfDayContext,
    DailyContextResponse,
    GreetingContext,
    PatternsResponse,
    ReadingCardSummary,
    TopCard,
    TopEmotion,
    WeeklySynthesisResponse,
)

from app.models.card import Card
from app.models.journal import JournalEntry
from app.models.gratitude import GratitudeEntry
from app.models.reading import Reading
from app.models.reading_card import ReadingCard
from app.models.user_streak import UserStreak
from app.models.numerology import DailyNumerologyReading
from app.models.intelligence_cache import IntelligenceCache

# ---------------------------------------------------------------------------
# Language guard (same logic as InsightsService)
# ---------------------------------------------------------------------------

_INDONESIAN_MARKERS = (
    "hari ini", "apakah", "bagaimana", "yang ", "untuk ", "dengan ",
    "anda ", "diri ", "kita ", "dalam ", "perasaan", "sekarang",
)


def _looks_indonesian(text: str) -> bool:
    lower = text.lower()
    return sum(1 for m in _INDONESIAN_MARKERS if m in lower) >= 2


# ---------------------------------------------------------------------------
# Prompt templates
# ---------------------------------------------------------------------------

_ENERGY_SYSTEM = """You are a compassionate wellness AI.
Generate a brief (1-2 sentence) daily energy message combining numerology and tarot.
Respond ONLY with valid JSON: {"vi": "...", "en": "..."}
Rules:
- "vi": write in Vietnamese (tiếng Việt)
- "en": write in English
- Warm, encouraging, specific to the number and card
- Keep tarot card names in their original English — do NOT translate card names (e.g. write 'The Moon', not 'Mặt Trăng')
- Do NOT use Indonesian, Malay, or any other language"""

_ENERGY_CARD_ONLY_SYSTEM = """You are a compassionate wellness AI.
Generate a brief (1-2 sentence) daily energy message based on a tarot card.
Respond ONLY with valid JSON: {"vi": "...", "en": "..."}
Rules:
- "vi": write in Vietnamese (tiếng Việt)
- "en": write in English
- Warm, encouraging, specific to the card name
- Keep tarot card names in their original English — do NOT translate card names (e.g. write 'The Moon', not 'Mặt Trăng')
- Do NOT use Indonesian, Malay, or any other language"""

_WEEKLY_SYSTEM = """You are a compassionate tarot reader and wellness guide giving a weekly reflection.
Respond ONLY with valid JSON:
{"content_vi": "...", "content_en": "...", "action_suggestions_vi": ["...", "...", "..."], "action_suggestions_en": ["...", "...", "..."]}
Rules:
- content_vi: Vietnamese (tiếng Việt), 2-3 sentences telling a warm, flowing story of this week's emotional journey
- content_en: English, 2-3 sentences with the same depth and narrative warmth
- Write a FLOWING NARRATIVE about the week's emotional themes and growth — NOT a card listing
- If referencing tarot cards, always keep their original English names (e.g. 'Nine of Wands', not 'Chín Gậy'; 'The Empress', not 'Nữ Hoàng') and weave them as symbolic themes in the story, never as a checklist
- action_suggestions: exactly 3 forward-looking suggestions for the week ahead per language — practical and encouraging
- Tone: warm, personal — like a trusted friend reflecting WITH you on your week
- Do NOT enumerate cards (no 'Card 1… Card 2…', no listing card names in sequence)
- Do NOT use Indonesian, Malay, or any other language"""

_PATTERNS_SYSTEM = """You are a compassionate wellness AI providing 30-day pattern insights.
Connect the data points into a cohesive, personalised narrative — don't just list facts.
Respond ONLY with valid JSON:
{
  "narrative_vi": "...",
  "narrative_en": "...",
  "key_insights_vi": ["...", "...", "..."],
  "key_insights_en": ["...", "...", "..."]
}
Rules:
- narrative_vi: Vietnamese (tiếng Việt), 2-3 sentences that weave together emotion patterns, peak hour, spread preference, and — if provided — the tarot cards that keep appearing, into a meaningful story about the user's inner life
- narrative_en: English, same depth and warmth
- key_insights_vi: exactly 3 short, specific, actionable observations in Vietnamese
- key_insights_en: exactly 3 short, specific, actionable observations in English
- Be warm, specific, and avoid generic wellness clichés
- Reference the actual data (emotions, hour, spread, recurring cards) to make it feel personal
- Do NOT use Indonesian, Malay, or any other language"""


class IntelligenceService:
    """Cross-feature intelligence engine."""

    def __init__(self, db: AsyncSession):
        self.db = db
        self._model = settings.OPENAI_MODEL
        # See insights_service.py: blocking LLM calls need a wider pool than
        # the previous default (2) which serialised concurrent requests.
        self._executor = ThreadPoolExecutor(
            max_workers=16, thread_name_prefix="intelligence-llm"
        )
        self._client = None
        if settings.OPENAI_API_KEY and OpenAI is not None:
            try:
                self._client = OpenAI(api_key=settings.OPENAI_API_KEY)
            except Exception:
                logger.warning("IntelligenceService: failed to init OpenAI client")

    # -----------------------------------------------------------------------
    # LLM helpers
    # -----------------------------------------------------------------------

    def _call_llm_json_sync(self, system: str, user: str, max_tokens: int = 250) -> Optional[dict]:
        if not self._client:
            return None
        try:
            resp = self._client.chat.completions.create(
                model=self._model,
                temperature=0.4,
                messages=[
                    {"role": "system", "content": system},
                    {"role": "user", "content": user},
                ],
                max_tokens=max_tokens,
            )
            return json.loads((resp.choices[0].message.content or "").strip())
        except Exception as e:
            logger.warning(f"IntelligenceService LLM call failed: {e}")
            return None

    async def _call_llm_json(self, system: str, user: str, max_tokens: int = 250) -> Optional[dict]:
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(
            self._executor, self._call_llm_json_sync, system, user, max_tokens
        )

    # -----------------------------------------------------------------------
    # DB cache helpers (one row per user+type+key, persists across sessions)
    # -----------------------------------------------------------------------

    async def _get_cache(self, user_id: int, cache_type: str, cache_key: str) -> Optional[dict]:
        """Return cached payload dict, or None if not found."""
        result = await self.db.execute(
            select(IntelligenceCache).where(
                IntelligenceCache.user_id == user_id,
                IntelligenceCache.cache_type == cache_type,
                IntelligenceCache.cache_key == cache_key,
            )
        )
        row = result.scalar_one_or_none()
        if row:
            try:
                return json.loads(row.payload)
            except Exception:
                return None
        return None

    async def _set_cache(self, user_id: int, cache_type: str, cache_key: str, payload: dict) -> None:
        """Persist payload to DB cache. Silently ignores duplicate-key conflicts."""
        try:
            entry = IntelligenceCache(
                user_id=user_id,
                cache_type=cache_type,
                cache_key=cache_key,
                payload=json.dumps(payload, default=str),
                computed_at=datetime.utcnow(),
            )
            self.db.add(entry)
            await self.db.commit()
        except Exception:
            await self.db.rollback()
            logger.debug(f"IntelligenceCache: skipped write for {cache_type}/{cache_key} (likely concurrent)")

    # -----------------------------------------------------------------------
    # Card of day (deterministic by user_id + date)
    # -----------------------------------------------------------------------

    async def _get_card_of_day(self, user_id: int, today: date) -> Optional[Card]:
        result = await self.db.execute(select(Card).order_by(Card.id))
        cards = result.scalars().all()
        if not cards:
            return None
        date_int = int(today.isoformat().replace("-", ""))
        return cards[(user_id * 31337 + date_int) % len(cards)]

    # -----------------------------------------------------------------------
    # Today's activity checks
    # -----------------------------------------------------------------------

    async def _last_emotion_today(
        self, user_id: int, today: date, tz_name: Optional[str] = None
    ) -> Optional[str]:
        start, end = user_day_bounds_utc(today, tz_name)
        result = await self.db.execute(
            select(JournalEntry.emotion_label)
            .where(JournalEntry.user_id == user_id,
                   JournalEntry.timestamp >= start,
                   JournalEntry.timestamp < end)
            .order_by(JournalEntry.timestamp.desc())
            .limit(1)
        )
        return result.scalar_one_or_none()

    async def _has_reading_today(
        self, user_id: int, today: date, tz_name: Optional[str] = None
    ) -> bool:
        start, end = user_day_bounds_utc(today, tz_name)
        result = await self.db.execute(
            select(func.count()).select_from(Reading).where(
                Reading.user_id == user_id,
                Reading.created_at >= start,
                Reading.created_at < end,
            )
        )
        return (result.scalar() or 0) > 0

    async def _has_gratitude_today(self, user_id: int, today: date) -> bool:
        result = await self.db.execute(
            select(func.count()).select_from(GratitudeEntry).where(
                GratitudeEntry.user_id == user_id,
                GratitudeEntry.date == today,
            )
        )
        return (result.scalar() or 0) > 0

    # -----------------------------------------------------------------------
    # Streak
    # -----------------------------------------------------------------------

    async def _get_streak(self, user_id: int) -> int:
        result = await self.db.execute(
            select(UserStreak.current_streak).where(UserStreak.user_id == user_id)
        )
        return result.scalar_one_or_none() or 0

    # -----------------------------------------------------------------------
    # Numerology daily reading
    # -----------------------------------------------------------------------

    async def _get_numerology_today(self, user_id: int, today: date):
        result = await self.db.execute(
            select(DailyNumerologyReading).where(
                DailyNumerologyReading.user_id == user_id,
                DailyNumerologyReading.reading_date == today,
            )
        )
        return result.scalar_one_or_none()

    # -----------------------------------------------------------------------
    # Energy message generation
    # -----------------------------------------------------------------------

    async def _generate_energy_message(
        self, card_name: str, keywords: list, personal_day_number: Optional[int]
    ) -> dict:
        if personal_day_number:
            user_prompt = (
                f"Personal day number: {personal_day_number}\n"
                f"Tarot card of the day: {card_name}\n"
                f"Card keywords: {', '.join(keywords or [])}"
            )
            system = _ENERGY_SYSTEM
        else:
            user_prompt = f"Tarot card of the day: {card_name}\nCard keywords: {', '.join(keywords or [])}"
            system = _ENERGY_CARD_ONLY_SYSTEM

        result = await self._call_llm_json(system, user_prompt, 300)

        if (
            result
            and isinstance(result.get("vi"), str)
            and isinstance(result.get("en"), str)
            and result["vi"]
            and not _looks_indonesian(result["vi"])
        ):
            return result
        return {}

    # -----------------------------------------------------------------------
    # Public: get_daily_context
    # -----------------------------------------------------------------------

    async def get_daily_context(
        self, user_id: int, today: date, tz_name: Optional[str] = None
    ) -> DailyContextResponse:
        # Sequential awaits: AsyncSession is a single connection and does not
        # support concurrent operations (asyncio.gather would raise
        # InvalidRequestError: "session is provisioning a new connection").
        card = await self._get_card_of_day(user_id, today)
        last_emotion = await self._last_emotion_today(user_id, today, tz_name)
        has_reading = await self._has_reading_today(user_id, today, tz_name)
        has_gratitude = await self._has_gratitude_today(user_id, today)
        streak = await self._get_streak(user_id)
        numerology = await self._get_numerology_today(user_id, today)

        # Recommended next step
        if not last_emotion:
            recommended = "feel"
        elif not has_reading:
            recommended = "heal"
        elif not has_gratitude:
            recommended = "reflect"
        else:
            recommended = "all_done"

        # Greeting context from numerology
        greeting = GreetingContext()
        if numerology:
            greeting.personal_day_number = getattr(numerology, 'personal_day_number', None)
            # day_insight is generated in Vietnamese; keep _vi, leave _en as None
            # rather than silently serving Vietnamese text to English users.
            greeting.personal_day_insight_vi = getattr(numerology, 'day_insight', None)
            greeting.personal_day_insight_en = None

        # Card of day
        card_ctx: Optional[CardOfDayContext] = None
        energy_vi: Optional[str] = None
        energy_en: Optional[str] = None

        if card:
            kw = getattr(card, 'keywords', []) or []
            if isinstance(kw, str):
                try:
                    kw = json.loads(kw)
                except Exception:
                    kw = []
            card_ctx = CardOfDayContext(
                name=card.name,
                image_url=getattr(card, 'image_url', None),
                keywords=kw[:5],
            )
            energy = await self._generate_energy_message(
                card.name, kw[:5],
                getattr(numerology, 'personal_day_number', None) if numerology else None,
            )
            energy_vi = energy.get("vi")
            energy_en = energy.get("en")

        return DailyContextResponse(
            greeting_context=greeting,
            card_of_day=card_ctx,
            today_energy_message_vi=energy_vi,
            today_energy_message_en=energy_en,
            last_emotion_today=last_emotion,
            streak_current=streak,
            recommended_next_step=recommended,
        )

    # -----------------------------------------------------------------------
    # Public: get_weekly_synthesis
    # -----------------------------------------------------------------------

    async def get_weekly_synthesis(self, user_id: int, week_start: date) -> WeeklySynthesisResponse:
        # ── Cache check ────────────────────────────────────────────────────────
        cache_key = week_start.isoformat()
        cached = await self._get_cache(user_id, "weekly", cache_key)
        if cached:
            try:
                return WeeklySynthesisResponse.model_validate(cached)
            except Exception:
                pass  # fall through to recompute if cached payload is malformed

        week_end = week_start + timedelta(days=6)
        start_dt = datetime(week_start.year, week_start.month, week_start.day)
        end_dt = datetime(week_end.year, week_end.month, week_end.day) + timedelta(days=1)

        # Fetch all data
        r1 = await self.db.execute(
            select(JournalEntry.emotion_label).where(
                JournalEntry.user_id == user_id,
                JournalEntry.timestamp >= start_dt,
                JournalEntry.timestamp < end_dt,
            )
        )
        emotions = r1.scalars().all()
        top_emotions = [
            TopEmotion(emotion=e, count=c)
            for e, c in Counter(emotions).most_common(5)
        ]
        top_3_str = ", ".join(e.emotion for e in top_emotions[:3]) or "none"

        r2 = await self.db.execute(
            select(GratitudeEntry.mood_tag).where(
                GratitudeEntry.user_id == user_id,
                GratitudeEntry.date >= week_start,
                GratitudeEntry.date <= week_end,
            )
        )
        mood_tags = [m for m in r2.scalars().all() if m]
        mood_str = ", ".join(m for m, _ in Counter(mood_tags).most_common(3)) or "none"

        r3 = await self.db.execute(
            select(Reading.question).where(
                Reading.user_id == user_id,
                Reading.created_at >= start_dt,
                Reading.created_at < end_dt,
            )
        )
        readings = [q for q in r3.scalars().all() if q]
        tarot_str = ", ".join(readings[:3]) or "none"

        # Reading cards drawn this week
        r4 = await self.db.execute(
            select(ReadingCard.reversed, ReadingCard.reading_id, Card.name, Reading.created_at)
            .join(Card, ReadingCard.card_id == Card.id)
            .join(Reading, ReadingCard.reading_id == Reading.id)
            .where(
                Reading.user_id == user_id,
                Reading.created_at >= start_dt,
                Reading.created_at < end_dt,
            )
            .order_by(Reading.created_at)
        )
        raw_cards = r4.all()
        # Build ReadingCardSummary list (deduplicate by reading_id+card_name, cap at 10)
        seen: set = set()
        reading_cards_week: list = []
        for row in raw_cards:
            key = (row.reading_id, row.name)
            if key not in seen:
                seen.add(key)
                reading_cards_week.append(
                    ReadingCardSummary(
                        card_name=row.name,
                        reversed=bool(row.reversed),
                        reading_date=row.created_at.date() if hasattr(row.created_at, 'date') else row.created_at,
                    )
                )
        reading_cards_week = reading_cards_week[:10]

        cards_str = (
            ", ".join(
                f"{rc.card_name} ({'reversed' if rc.reversed else 'upright'})"
                for rc in reading_cards_week
            )
        ) or "none"

        user_prompt = (
            f"Weekly period: {week_start.isoformat()} to {week_end.isoformat()}\n"
            f"Dominant emotions: {top_3_str}\n"
            f"Gratitude themes: {mood_str}\n"
            f"Tarot questions asked: {tarot_str}\n"
            f"Cards drawn this week: {cards_str}\n\n"
            f"Write a warm narrative reflection on this week's emotional journey. "
            f"Focus on feelings and inner themes — weave the tarot symbolism naturally if relevant, "
            f"but do not list the cards."
        )

        result = await self._call_llm_json(_WEEKLY_SYSTEM, user_prompt, max_tokens=700)

        # Fallback content
        content_vi = "Hãy tiếp tục hành trình chữa lành của bạn. Mỗi ngày bạn chọn hiểu mình là một bước tiến đáng trân trọng."
        content_en = "Continue your healing journey. Every day you choose self-awareness is a meaningful step forward."
        suggestions_vi = ["Dành 5 phút thở sâu", "Ghi lại một điều biết ơn", "Rút một lá Tarot"]
        suggestions_en = ["Take 5 minutes to breathe", "Write one gratitude note", "Draw one Tarot card"]

        if (
            result
            and isinstance(result.get("content_vi"), str)
            and isinstance(result.get("content_en"), str)
            and isinstance(result.get("action_suggestions_vi"), list)
            and len(result["action_suggestions_vi"]) == 3
            and isinstance(result.get("action_suggestions_en"), list)
            and len(result["action_suggestions_en"]) == 3
            and not _looks_indonesian(result["content_vi"])
        ):
            content_vi = result["content_vi"]
            content_en = result["content_en"]
            suggestions_vi = result["action_suggestions_vi"]
            suggestions_en = result["action_suggestions_en"]

        response = WeeklySynthesisResponse(
            week_start=week_start,
            week_end=week_end,
            top_emotions=top_emotions,
            content_vi=content_vi,
            content_en=content_en,
            action_suggestions_vi=suggestions_vi,
            action_suggestions_en=suggestions_en,
            reading_cards_week=reading_cards_week,
        )
        # Persist to DB cache so future loads return instantly
        await self._set_cache(user_id, "weekly", cache_key, response.model_dump(mode="json"))
        return response

    # -----------------------------------------------------------------------
    # Public: get_patterns
    # -----------------------------------------------------------------------

    async def get_patterns(self, user_id: int, today: date) -> PatternsResponse:
        # ── Cache check ────────────────────────────────────────────────────────
        cache_key = today.isoformat()
        cached = await self._get_cache(user_id, "patterns", cache_key)
        if cached:
            try:
                return PatternsResponse.model_validate(cached)
            except Exception:
                pass  # fall through to recompute if cached payload is malformed

        window_start = today - timedelta(days=29)
        start_dt = datetime(window_start.year, window_start.month, window_start.day)
        end_dt = datetime(today.year, today.month, today.day) + timedelta(days=1)

        # Emotions
        r1 = await self.db.execute(
            select(JournalEntry.emotion_label).where(
                JournalEntry.user_id == user_id,
                JournalEntry.timestamp >= start_dt,
                JournalEntry.timestamp < end_dt,
            )
        )
        emotions = r1.scalars().all()
        emotion_trend = [
            TopEmotion(emotion=e, count=c)
            for e, c in Counter(emotions).most_common(5)
        ]

        # Peak activity hour
        r2 = await self.db.execute(
            select(JournalEntry.timestamp).where(
                JournalEntry.user_id == user_id,
                JournalEntry.timestamp >= start_dt,
                JournalEntry.timestamp < end_dt,
            )
        )
        timestamps = r2.scalars().all()
        peak_hour: Optional[int] = None
        if timestamps:
            hours = [ts.hour for ts in timestamps if ts]
            if hours:
                peak_hour = Counter(hours).most_common(1)[0][0]

        # Most used spread
        r3 = await self.db.execute(
            select(Reading.spread, Reading.id).where(
                Reading.user_id == user_id,
                Reading.created_at >= start_dt,
                Reading.created_at < end_dt,
            )
        )
        spread_rows = r3.all()
        spreads = [row.spread for row in spread_rows if row.spread]
        most_used_spread: Optional[str] = None
        if spreads:
            most_used_spread = Counter(spreads).most_common(1)[0][0]

        # Reading IDs for this window (for reading_cards query)
        reading_ids = [row.id for row in spread_rows]
        total_readings = len(spreads)
        total_journals = len(emotions)

        # Top cards drawn over 30 days (from reading_cards)
        top_cards_30d: list = []
        if reading_ids:
            r_cards = await self.db.execute(
                select(Card.name, ReadingCard.reversed)
                .join(Card, ReadingCard.card_id == Card.id)
                .where(ReadingCard.reading_id.in_(reading_ids))
            )
            card_rows = r_cards.all()
            name_counter: Counter = Counter(row.name for row in card_rows)
            reversed_counter: Counter = Counter(row.name for row in card_rows if row.reversed)
            for card_name, count in name_counter.most_common(5):
                top_cards_30d.append(
                    TopCard(
                        card_name=card_name,
                        times_drawn=count,
                        reversed_count=reversed_counter.get(card_name, 0),
                    )
                )

        # Consistency score (active days across journals + readings)
        active_days: set = set()
        for ts in timestamps:
            if ts:
                active_days.add(ts.date() if hasattr(ts, 'date') else ts)
        r4 = await self.db.execute(
            select(Reading.created_at).where(
                Reading.user_id == user_id,
                Reading.created_at >= start_dt,
                Reading.created_at < end_dt,
            )
        )
        for ts in r4.scalars().all():
            if ts:
                d = ts.date() if hasattr(ts, 'date') else ts
                active_days.add(d)

        consistency = round(len(active_days) / 30, 2)

        # ── New user: skip LLM, return early ────────────────────────────────
        if total_readings == 0 and total_journals == 0:
            return PatternsResponse(
                emotion_trend=[],
                peak_activity_hour=None,
                most_used_spread=None,
                total_readings_30d=0,
                total_journals_30d=0,
                consistency_score=0.0,
                is_new_user=True,
            )

        # ── Build LLM user prompt ────────────────────────────────────────────
        top_emotions_str = (
            ", ".join(f"{e.emotion} ({e.count}×)" for e in emotion_trend[:3])
            if emotion_trend else "none recorded"
        )
        spread_names = {
            "single": "Single card",
            "three_card": "Three card",
            "five_card": "Five card",
            "clarity_three": "Clarity (three card)",
            "action_three": "Action (three card)",
        }
        spread_display = spread_names.get(most_used_spread or "", most_used_spread or "none")
        peak_display = f"{peak_hour}:00" if peak_hour is not None else "no peak detected"
        consistency_pct = round(consistency * 100)

        user_prompt = (
            f"30-day summary:\n"
            f"- Top emotions: {top_emotions_str}\n"
            f"- Peak reflection hour: {peak_display}\n"
            f"- Most used tarot spread: {spread_display}\n"
            f"- Total tarot readings: {total_readings}\n"
            f"- Total journal entries: {total_journals}\n"
            f"- Consistency (active days/30): {consistency_pct}%\n"
        )
        if top_cards_30d:
            cards_summary = ", ".join(
                f"{tc.card_name} ×{tc.times_drawn}"
                + (f" ({tc.reversed_count} reversed)" if tc.reversed_count else "")
                for tc in top_cards_30d[:3]
            )
            user_prompt += f"- Most drawn cards: {cards_summary}\n"
        user_prompt += "\nConnect these data points into a warm, personalised narrative."

        llm_result = await self._call_llm_json(_PATTERNS_SYSTEM, user_prompt, max_tokens=500)

        narrative_vi: Optional[str] = None
        narrative_en: Optional[str] = None
        key_insights_vi: List[str] = []
        key_insights_en: List[str] = []

        if llm_result and isinstance(llm_result, dict):
            raw_vi = llm_result.get("narrative_vi", "")
            raw_en = llm_result.get("narrative_en", "")
            # Language guard — reject if Vietnamese narrative looks Indonesian
            if (
                raw_vi and isinstance(raw_vi, str)
                and not _looks_indonesian(raw_vi)
                and raw_en and isinstance(raw_en, str)
            ):
                narrative_vi = raw_vi
                narrative_en = raw_en
                ki_vi = llm_result.get("key_insights_vi", [])
                ki_en = llm_result.get("key_insights_en", [])
                if isinstance(ki_vi, list) and isinstance(ki_en, list):
                    key_insights_vi = [s for s in ki_vi if isinstance(s, str)][:3]
                    key_insights_en = [s for s in ki_en if isinstance(s, str)][:3]

        response = PatternsResponse(
            emotion_trend=emotion_trend,
            peak_activity_hour=peak_hour,
            most_used_spread=most_used_spread,
            total_readings_30d=total_readings,
            total_journals_30d=total_journals,
            consistency_score=consistency,
            narrative_vi=narrative_vi,
            narrative_en=narrative_en,
            key_insights_vi=key_insights_vi,
            key_insights_en=key_insights_en,
            is_new_user=False,
            top_cards_30d=top_cards_30d,
        )
        # Persist to DB cache so future loads return instantly
        await self._set_cache(user_id, "patterns", cache_key, response.model_dump(mode="json"))
        return response
