import json
from typing import Dict
from typing import Any, Optional
import asyncio
from sqlalchemy.orm import Session
from loguru import logger

from concurrent.futures import ThreadPoolExecutor

try:
    from openai import OpenAI  # OpenAI SDK v1
except Exception:  # pragma: no cover
    OpenAI = None

from app.core.config import settings
from app.utils.numerology_prompts import (
    PERSONAL_DAY_PROMPT,
    PERSONAL_MONTH_PROMPT,
    PERSONAL_YEAR_PROMPT,
)


class AINumerologyService:
    """Service for generating AI-powered numerology insights."""

    def __init__(self, db: Session):
        self.db = db
        api_key = settings.OPENAI_API_KEY
        self._model = settings.OPENAI_MODEL
        self.system_prompt = "Trả lời CHỈ MỘT DÒNG JSON hợp lệ."
        self._executor = ThreadPoolExecutor(max_workers=3)  # For parallel LLM calls

        logger.debug(f"OpenAI API Key: {'set' if api_key else 'not set'}")
        logger.debug(f"Using OpenAI Model: {self._model}")

        if api_key and OpenAI is not None:
            try:
                self._client = OpenAI(api_key=api_key)
            except Exception:
                logger.warning(
                    "Failed to initialize OpenAI client, falling back to MockProvider."
                )
                self._client = None

    # --------------------------
    # Helpers: validation & LLM call
    # --------------------------
    def _call_llm_json_sync(
        self, system: str, user: str, max_tokens: int = 400, temp: float = 0.25
    ) -> Optional[Any]:
        """
        Synchronous LLM call - to be run in executor.
        Returns parsed JSON object or None on failure.
        """
        if self._client:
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
            except Exception as e:
                logger.warning(f"LLM call failed: {e}")
                return None
        else:
            # Mock provider returns a string; we expect JSON-like output from mock too
            try:
                content = self.llm.complete(user)
            except Exception:
                return None

        try:
            return json.loads(content)
        except Exception:
            logger.warning(
                "Failed to parse LLM JSON response. Raw content: %s", content
            )
            return None

    async def _call_llm_json(
        self, system: str, user: str, max_tokens: int = 400, temp: float = 0.25
    ) -> Optional[Any]:
        """Async wrapper that runs sync LLM call in thread pool."""
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(
            self._executor, self._call_llm_json_sync, system, user, max_tokens, temp
        )

    async def generate_daily_insights(
        self,
        user_id: int,
        life_path_number: int,
        personal_day: int,
        personal_month: int,
        personal_year: int,
    ) -> Dict:
        """Generate all insights for a day using AI - calls all LLMs concurrently."""

        # Call all three LLM functions concurrently
        day_task = self._generate_day_insights(life_path_number, personal_day)
        month_task = self._generate_month_insights(life_path_number, personal_month)
        year_task = self._generate_year_insights(life_path_number, personal_year)

        # Wait for all to complete in parallel
        day_insights, month_insights, year_insights = await asyncio.gather(
            day_task, month_task, year_task
        )

        return {**day_insights, **month_insights, **year_insights}

    async def _generate_day_insights(self, life_path: int, personal_day: int) -> Dict:
        """Generate insights for Personal Day."""
        user_prompt = PERSONAL_DAY_PROMPT.format(
            life_path=life_path, personal_day=personal_day
        )

        response = await self._call_llm_json(self.system_prompt, user_prompt)

        # Parse JSON response
        try:
            return {
                "day_insight": response.get("insight"),
                "day_journal_prompt": response.get("journal_prompt"),
                "day_tarot_question": response.get("tarot_question"),
                "day_primary_action": response.get("primary_action", "journal"),
            }
        except (json.JSONDecodeError, AttributeError):
            # Fallback
            return {
                "day_insight": str(response) if response else None,
                "day_journal_prompt": None,
                "day_tarot_question": None,
                "day_primary_action": "journal",
            }

    async def _generate_month_insights(
        self, life_path: int, personal_month: int
    ) -> Dict:
        """Generate insights for Personal Month."""
        user_prompt = PERSONAL_MONTH_PROMPT.format(
            life_path=life_path, personal_month=personal_month
        )

        response = await self._call_llm_json(self.system_prompt, user_prompt)

        try:
            return {
                "month_insight": response.get("insight"),
                "month_tarot_suggestion": response.get("tarot_suggestion"),
                "month_journal_prompts": response.get("journal_prompts", []),
            }
        except (json.JSONDecodeError, AttributeError):
            return {
                "month_insight": str(response) if response else None,
                "month_tarot_suggestion": None,
                "month_journal_prompts": [],
            }

    async def _generate_year_insights(self, life_path: int, personal_year: int) -> Dict:
        """Generate insights for Personal Year."""

        user_prompt = PERSONAL_YEAR_PROMPT.format(
            life_path=life_path, personal_year=personal_year
        )

        response = await self._call_llm_json(self.system_prompt, user_prompt)

        try:
            return {"year_insight": response.get("insight")}
        except (json.JSONDecodeError, AttributeError):
            return {"year_insight": str(response)[:300] if response else None}
