# app/services/agent_service.py
from __future__ import annotations
from dataclasses import dataclass
from typing import Dict, List, Tuple, Optional, Any
from uuid import uuid4
import random
import json
from loguru import logger
from datetime import datetime, timezone
import traceback

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.ai.provider import MockProvider
from app.models.card import Card  # DB model with image url
from app.core.config import settings
from app.models.reading import Reading
from app.models.reading_card import ReadingCard

try:
    from openai import OpenAI  # OpenAI SDK v1
except Exception:  # pragma: no cover
    OpenAI = None


@dataclass
class _SessionCard:
    id: str
    title: str
    deck_card_id: int
    image_url: Optional[str]
    content: str
    reversed: bool = False


class AgentService:
    """
    Flexible AgentService for Rider-Waite (78) Tarot.
    - suggest_spreads(question) -> asks LLM to suggest 1-3 spreads with positions (1..7)
    - create_cards_for_question(db, question, deck_id, spread_id OR spread_object) -> create session + cards
    - reveal_card persists ReadingCard and returns _SessionCard
    - recommendations synthesizes final notes
    """

    # Prompt templates (Vietnamese) - easy to customize
    SUGGEST_PROMPT_TEMPLATE = (
        "Bạn là Tarot Oracle chuyên dùng bộ Rider-Waite (78 lá: 22 Major, 56 Minor). "
        "Phân tích câu hỏi của người dùng và gợi ý **1 tới 3** spread phù hợp. "
        "TRẢ VỀ CHỈ MỘT DÒNG JSON hợp lệ, theo schema:\n"
        '{{"spreads":[{{"id":"<id hoặc empty để tạo custom>","name":"<tên ngắn>","description":"<1 dòng>","positions":["<tiêu đề vị trí 1>", "..."]}} ]}}\n'
        "- Mỗi spread có positions: danh sách tiêu đề vị trí (1..7 phần tử), tiếng Việt, ngắn gọn.\n"
        "- Không thêm text ngoài JSON.\n"
        "Câu hỏi: '{question}'"
    )

    CARD_MESSAGE_TEMPLATE = (
        "Bạn là một Oracle Tarot, dùng bộ Rider-Waite. "
        "Cho vị trí '{position}' trong spread '{spread_name}' liên quan đến câu hỏi: '{question}', "
        "hãy viết 1 đoạn ngắn (1-3 câu) mô tả thông điệp lá bài (upright và nếu là reversed thì có 1 câu bổ sung). "
        "Sử dụng ý nghĩa chuẩn Rider-Waite, kết hợp trực giác đọc. Trả về **chỉ** phần nội dung (không JSON)."
    )

    def __init__(self) -> None:
        self._sessions: Dict[str, Dict[str, _SessionCard]] = {}
        self._revealed: Dict[str, set[str]] = {}
        self._reading_ids: Dict[str, int] = {}  # Map session_id -> reading_id
        self.llm = MockProvider()
        self._client: Optional[object] = None
        self._model = settings.OPENAI_MODEL
        api_key = settings.OPENAI_API_KEY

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

        # Built-in spread library (can be extended)
        self.all_spreads = [
            {
                "id": "single-card",
                "name": "1 lá – Thông điệp",
                "description": "Một thông điệp trọng tâm, nhanh gọn.",
                "positions": ["Thông điệp"],
            },
            {
                "id": "three-card",
                "name": "3 lá – Hiện tại / Thử thách / Hướng đi",
                "description": "Hiểu tình hình hiện tại, chướng ngại và hướng giải quyết.",
                "positions": ["Hiện tại", "Thử thách", "Hướng đi"],
            },
            {
                "id": "five-card",
                "name": "5 lá – Toàn cảnh",
                "description": "Khám phá từ quá khứ đến giải pháp cụ thể.",
                "positions": [
                    "Quá khứ",
                    "Hiện tại",
                    "Tương lai",
                    "Nguyên nhân",
                    "Giải pháp",
                ],
            },
            {
                "id": "seven-card",
                "name": "7 lá – Hành trình chi tiết",
                "description": "Xem xét hành trình, cơ hội, rủi ro và lời khuyên.",
                "positions": [
                    "Gốc rễ",
                    "Hiện trạng",
                    "Mục tiêu",
                    "Cơ hội",
                    "Rủi ro",
                    "Hành động",
                    "Kết quả",
                ],
            },
            {
                "id": "clarity-three",
                "name": "3 lá – Làm rõ",
                "description": "Dùng để làm sáng tỏ bản chất và hành động.",
                "positions": ["Bản chất", "Hành động", "Kết quả"],
            },
            {
                "id": "action-three",
                "name": "3 lá – Hành động cụ thể",
                "description": "Tập trung vào bước tiếp theo và hỗ trợ.",
                "positions": ["Cản trở", "Hỗ trợ", "Bước tiếp"],
            },
        ]
        self.spread_index = {s["id"]: s for s in self.all_spreads}

    # --------------------------
    # Helpers: validation & LLM call
    # --------------------------
    def _call_llm_json(
        self, system: str, user: str, max_tokens: int = 400, temp: float = 0.25
    ) -> Optional[Any]:
        """
        Synchronous wrapper: call LLM if available, otherwise MockProvider.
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

    def _validate_and_normalize_spread(self, s: dict) -> Optional[dict]:
        """
        Normalize a single spread object returned by LLM or provided by caller.
        Ensure positions length 1..7, all strings non-empty.
        If id empty, generate custom id.
        """
        try:
            sid = (s.get("id") or "").strip()
            name = (s.get("name") or "").strip()
            description = (s.get("description") or "").strip()
            positions = s.get("positions", [])
            if not isinstance(positions, list):
                return None
            positions = [
                p.strip() for p in positions if isinstance(p, str) and p.strip()
            ]
            if not (1 <= len(positions) <= 7):
                return None

            if not sid:
                sid = "custom-" + uuid4().hex[:8]

            # fill name/description from known spreads if missing
            if (not name or not description) and sid in self.spread_index:
                known = self.spread_index[sid]
                name = name or known["name"]
                description = description or known["description"]

            return {
                "id": sid,
                "name": name or sid,
                "description": description,
                "positions": positions,
            }
        except Exception:
            return None

    # --------------------------
    # Public API: suggest_spreads
    # --------------------------
    async def suggest_spreads(self, question: str, max_spreads: int = 3) -> List[dict]:
        """
        Ask LLM to suggest 1..max_spreads spreads (each 1..7 positions).
        Returns validated list of spreads (each: id, name, description, positions).
        Falls back to heuristics if LLM fails.
        """
        try:
            question = (question or "").strip()
            if not question:
                logger.warning("Empty question provided to suggest_spreads")
                return [self.spread_index["three-card"]]

            system = "Trả lời CHỈ MỘT DÒNG JSON hợp lệ."
            user_prompt = self.SUGGEST_PROMPT_TEMPLATE.format(question=question)

            data = self._call_llm_json(system, user_prompt)
            normalized = []

            if isinstance(data, dict):
                raw_spreads = data.get("spreads", [])
                if isinstance(raw_spreads, list):
                    for s in raw_spreads:
                        ns = self._validate_and_normalize_spread(s)
                        if ns:
                            normalized.append(ns)
                        if len(normalized) >= max_spreads:
                            break

            if normalized:
                logger.debug(f"LLM suggested spreads: {[s['id'] for s in normalized]}")
                return normalized

            # Heuristic fallback (very defensive)
            logger.debug("Using heuristic fallback for suggest_spreads")
            ql = question.lower()
            suggested = []

            def add(spread_obj, reason=None):
                s = {
                    "id": spread_obj["id"],
                    "name": spread_obj["name"],
                    "description": spread_obj["description"],
                    "positions": spread_obj["positions"],
                }
                suggested.append(s)

            if any(k in ql for k in ["nhanh", "tư vấn", "ý kiến", "cảm nhận"]):
                add(self.spread_index["single-card"])
            if any(
                k in ql
                for k in ["tình huống", "vấn đề", "thử thách", "khó khăn", "mối lo"]
            ):
                add(self.spread_index["three-card"])
            if any(
                k in ql for k in ["quá khứ", "tương lai", "hành trình", "định hướng"]
            ):
                add(self.spread_index["five-card"])
            if not suggested:
                add(self.spread_index["three-card"])

            return suggested[:max_spreads]
        except Exception as e:
            traceback.print_exc()
            logger.error(f"Error in suggest_spreads: {e}", exc_info=True)
            return [self.spread_index["three-card"]]

    # --------------------------
    # Public API: create_cards_for_question
    # --------------------------
    async def create_cards_for_question(
        self,
        db: AsyncSession,
        question: str,
        deck_id: int,
        spread_id: Optional[str] = None,
        spread_object: Optional[dict] = None,
        reversed_probability: float = 0.25,
        seed: Optional[int] = None,
        user_id: Optional[int] = None,  # NEW
    ) -> Tuple[str, List[_SessionCard], dict]:
        """
        Create a session of cards for ONE chosen spread.
        - If spread_object provided, it will be used (must pass validation).
        - Else if spread_id provided and matches known spreads, use that.
        - Else call suggest_spreads(question) and take first result.
        Returns (session_id, session_cards, spread_used)
        """
        logger.info(f"User {user_id} creating cards for question: {question}")

        try:
            # load deck
            res = await db.execute(select(Card).where(Card.deck_id == deck_id))
            deck_cards: List[Card] = list(res.scalars().all())
            if not deck_cards:
                raise ValueError("No cards found for this deck")

            # ensure deck has at least as many unique cards as positions requested later
            # determine spread to use
            spread_used: Optional[dict] = None

            # 1) If caller passed full spread object, validate & normalize
            if spread_object:
                ns = self._validate_and_normalize_spread(spread_object)
                if ns:
                    spread_used = ns
                    logger.debug(f"Using spread_object: {spread_used['id']}")
                else:
                    logger.warning("Invalid spread_object provided, will fallback")
                    # Don't raise, allow fallback to next option

            # 2) If caller passed spread_id that matches built-in
            if not spread_used and spread_id:
                if spread_id in self.spread_index:
                    s = self.spread_index[spread_id]
                    spread_used = {
                        "id": s["id"],
                        "name": s["name"],
                        "description": s["description"],
                        "positions": s["positions"],
                    }
                    logger.debug(f"Using built-in spread_id: {spread_id}")
                else:
                    logger.warning(f"Unknown spread_id '{spread_id}', will fallback")
                    # Don't raise, allow fallback to next option

            # 3) otherwise, ask LLM for suggestions and pick first
            if not spread_used:
                logger.debug("No spread provided, asking LLM for suggestions")
                suggestions = await self.suggest_spreads(question, max_spreads=1)
                if not suggestions:
                    # fallback to simple 3-card
                    logger.debug("LLM returned no suggestions, using default 3-card")
                    s = self.spread_index["three-card"]
                    spread_used = {
                        "id": s["id"],
                        "name": s["name"],
                        "description": s["description"],
                        "positions": s["positions"],
                    }
                else:
                    spread_used = suggestions[0]
                    logger.debug(f"Using LLM suggestion: {spread_used['id']}")

            positions = spread_used["positions"]
            k = len(positions)
            if k > len(deck_cards):
                raise ValueError(
                    f"Not enough cards in deck ({len(deck_cards)}) to satisfy spread positions ({k})"
                )

            # choose cards randomly (seed optional)
            rnd = random.Random(seed) if seed is not None else random
            chosen_cards = rnd.sample(deck_cards, k)

            # create session
            session_id = str(uuid4())
            session_cards: List[_SessionCard] = []

            for pos_title, dc in zip(positions, chosen_cards):
                try:
                    is_reversed = rnd.random() < reversed_probability
                    # Build card content using LLM (upright + reversed optional)
                    msg = self.CARD_MESSAGE_TEMPLATE.format(
                        position=pos_title,
                        spread_name=spread_used["name"],
                        question=question,
                    )
                    # Use _complete-like logic but synchronous for brevity: prefer LLM if available
                    if self._client:
                        try:
                            resp = self._client.chat.completions.create(
                                model=self._model,
                                temperature=0.6,
                                messages=[
                                    {
                                        "role": "system",
                                        "content": "Bạn là một Oracle Tarot ngắn gọn, không thêm JSON.",
                                    },
                                    {"role": "user", "content": msg},
                                ],
                                max_tokens=200,
                            )
                            content = (resp.choices[0].message.content or "").strip()
                        except Exception as e:
                            logger.warning(
                                f"LLM call failed for card content, using mock: {e}"
                            )
                            content = self.llm.complete(msg)
                    else:
                        content = self.llm.complete(msg)

                    sc = _SessionCard(
                        id=str(uuid4()),
                        title=pos_title,
                        deck_card_id=dc.id,
                        image_url=getattr(dc, "image_url", None),
                        content=content,
                        reversed=is_reversed,
                    )
                    session_cards.append(sc)
                except Exception as e:
                    logger.error(
                        f"Error creating session card for position {pos_title}: {e}"
                    )
                    # Continue with placeholder content
                    sc = _SessionCard(
                        id=str(uuid4()),
                        title=pos_title,
                        deck_card_id=dc.id,
                        image_url=getattr(dc, "image_url", None),
                        content="Thông điệp đang được chuẩn bị...",
                        reversed=False,
                    )
                    session_cards.append(sc)

            # register session
            self._sessions[session_id] = {c.id: c for c in session_cards}
            self._revealed[session_id] = set()

            # Persist Reading record
            try:
                reading = Reading(
                    user_id=user_id,
                    spread=spread_used["name"],
                    deck_id=deck_id,
                    question=question,
                    reading_text="",
                    created_at=datetime.now(timezone.utc)
                    .astimezone(timezone.utc)
                    .replace(tzinfo=None),
                )
                db.add(reading)
                await db.flush()
                self._reading_ids[session_id] = reading.id
                await db.commit()
            except Exception as e:
                logger.error(f"Error persisting reading: {e}", exc_info=True)
                await db.rollback()
                # Still return session with cards even if DB persist failed
                pass

            return session_id, session_cards, spread_used
        except Exception as e:
            traceback.print_exc()
            logger.error(f"Error in create_cards_for_question: {e}", exc_info=True)
            raise

    # --------------------------
    # reveal_card (persist ReadingCard)
    # --------------------------
    async def reveal_card(
        self,
        db: AsyncSession,
        session_id: str,
        session_card_id: str,
        user_id: Optional[int] = None,
    ) -> _SessionCard:
        logger.info(
            f"User {user_id} revealing card {session_card_id} from session {session_id}"
        )

        try:
            session = self._sessions.get(session_id)
            if not session or session_card_id not in session:
                raise KeyError("Card not found")

            self._revealed.setdefault(session_id, set()).add(session_card_id)
            card = session[session_card_id]

            # Persist ReadingCard to database
            try:
                reading_id = self._reading_ids.get(session_id)
                if reading_id:
                    reading_card = ReadingCard(
                        reading_id=reading_id,
                        card_id=card.deck_card_id,
                        position=card.title,
                        reversed=card.reversed,
                        content=card.content,
                    )
                    db.add(reading_card)
                    await db.commit()
            except Exception as e:
                logger.error(f"Error persisting reading card: {e}", exc_info=True)
                await db.rollback()
                # Still return card even if DB persist failed

            return card
        except Exception as e:
            traceback.print_exc()
            logger.error(f"Error in reveal_card: {e}", exc_info=True)
            raise

    # --------------------------
    # recommendations (unchanged, but kept robust)
    # --------------------------
    async def recommendations(
        self,
        db: AsyncSession,
        session_id: str,
        user_id: Optional[int] = None,
    ) -> Tuple[List[str], List[str], str]:
        logger.info(f"User {user_id} finalizing session {session_id}")

        try:
            session = self._sessions.get(session_id)
            if not session:
                raise KeyError("Session not found")

            revealed_ids = list(self._revealed.get(session_id, []))
            if not revealed_ids:
                return (["Hãy mở các lá bài để nhận gợi ý phù hợp hơn."], [], "")

            snippets = [session[cid].content for cid in revealed_ids]
            all_content = "\n\n".join(snippets)

            def _llm_short_list(prompt_text):
                try:
                    if self._client:
                        try:
                            resp = self._client.chat.completions.create(
                                model=self._model,
                                temperature=0.4,
                                messages=[
                                    {
                                        "role": "system",
                                        "content": "Trả lời ngắn gọn, liệt kê nếu cần.",
                                    },
                                    {"role": "user", "content": prompt_text},
                                ],
                                max_tokens=250,
                            )
                            return (resp.choices[0].message.content or "").strip()
                        except Exception as e:
                            logger.warning(f"LLM call failed in _llm_short_list: {e}")
                            return self.llm.complete(prompt_text)
                    else:
                        return self.llm.complete(prompt_text)
                except Exception as e:
                    logger.error(f"Error in _llm_short_list: {e}")
                    return ""

            rec_synthesis = _llm_short_list(
                "Từ các thông điệp sau, hãy đưa ra 3 gợi ý hành động cụ thể, ngắn gọn (gạch đầu dòng):\n\n"
                + all_content
            )
            rec_lines = [
                l.strip("•- ").strip() for l in rec_synthesis.split("\n") if l.strip()
            ]
            recommendations = [l for l in rec_lines if l][:3] or [rec_synthesis]

            caution_synthesis = _llm_short_list(
                "Dựa trên các thông điệp sau, hãy đưa ra 3 cảnh báo/điều cần lưu ý (gạch đầu dòng), ngắn gọn:\n\n"
                + all_content
            )
            caution_lines = [
                l.strip("•- ").strip()
                for l in caution_synthesis.split("\n")
                if l.strip()
            ]
            cautions = [l for l in caution_lines if l][:3]

            energy_synthesis = _llm_short_list(
                "Viết 1-2 câu ngắn gọn về cách align với năng lượng hiện tại:\n\n"
                + all_content
            )
            energy_alignment = energy_synthesis.strip()

            # Persist to reading
            try:
                reading_id = self._reading_ids.get(session_id)
                if reading_id:
                    reading = await db.get(Reading, reading_id)
                    if reading:
                        reading.reading_text = (
                            f"Recommendations:\n"
                            + "\n".join(f"- {r}" for r in recommendations)
                            + f"\n\nCautions:\n"
                            + "\n".join(f"- {c}" for c in cautions)
                            + f"\n\nEnergy Alignment:\n{energy_alignment}"
                        )
                        await db.commit()
            except Exception as e:
                logger.error(f"Error persisting recommendations: {e}", exc_info=True)
                await db.rollback()

            return recommendations, cautions, energy_alignment
        except Exception as e:
            traceback.print_exc()
            logger.error(f"Error in recommendations: {e}", exc_info=True)
            raise


# Create singleton service
agent_service = AgentService()
