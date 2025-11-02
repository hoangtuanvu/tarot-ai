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
from app.core.config import settings
from app.models.card import Card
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
    position: str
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
        "Bạn là Tarot Oracle chuyên dùng bộ Rider-Waite (78 lá: 22 Major, 56 Minor). "
        "Phân tích lá bài sau cho vị trí **{position}** trong spread **{spread_name}** liên quan đến câu hỏi: **{question}**.\n\n"
        "**Lá bài:** {card_title}\n"
        "**Hướng:** {orientation}\n\n"
        "Hãy viết 1 đoạn ngắn (1-3 câu) mô tả thông điệp của lá bài này ở vị trí này. "
        "Tính đến hướng lá bài. "
        "Sử dụng ý nghĩa chuẩn Rider-Waite, kết hợp trực giác đọc và bối cảnh câu hỏi. "
        "Trả về **chỉ** phần nội dung (không JSON)."
    )

    SUGGEST_CLARIFY_QUESTIONS_TEMPLATE = (
        "Bạn là Tarot Oracle chuyên dùng bộ Rider-Waite (78 lá: 22 Major, 56 Minor). Dựa trên câu hỏi gốc và reading của người dùng, "
        "hãy gợi ý **4 câu hỏi làm rõ** để khám phá sâu hơn.\n"
        "Câu hỏi gốc: '{original_question}'\n"
        "Thông điệp từ reading: '{reading_text}'\n\n"
        "Trả về JSON:\n"
        '{{"questions":["<câu 1>","<câu 2>","<câu 3>","<câu 4>"]}}\n'
        "Mỗi câu hỏi phải:\n"
        "- Cụ thể hơn câu gốc\n"
        "- Khám phá chi tiết hoặc hướng hành động\n"
        "- Không trùng lặp\n"
        "- Dài 10-20 từ\n"
        "Chỉ trả JSON, không thêm text."
    )

    SUGGEST_CLARIFY_SPREAD_TEMPLATE = (
        "Bạn là Tarot Oracle. Chọn **1-2 spread** phù hợp nhất để gợi ý nên làm gì theo theo. Thông tin bao gồm:\n"
        "Câu gốc: '{original_question}'\n"
        "Câu làm rõ: '{clarification_question}'\n"
        "Nội dung tổng hợp từ readings: '{synthesis_summary}'\n\n"
        "Trả về JSON:\n"
        '{{"spreads":[{{"id":"<id hoặc empty để tạo custom>","name":"<tên ngắn>","description":"<1 dòng>","positions":["<tiêu đề vị trí 1>", "..."]}} ],'
        '"reason":"<tại sao spread này phù hợp>"}}\n'
        "Ưu tiên spreads 2-3 lá để focus, tiếng Việt, ngắn gọn. Chỉ trả JSON, không thêm text."
    )

    CLARIFICATION_SYNTHESIS_TEMPLATE = (
        "Bạn là Tarot Oracle. Tạo synthesis ngắn gọn cho reading làm rõ:\n"
        "Câu gốc: '{original_question}'\n"
        "Câu làm rõ: '{clarification_question}'\n"
        "Thông điệp từ reading gốc: '{parent_synthesis}'\n"
        "Thông điệp từ reading làm rõ: '{clarification_synthesis}'\n\n"
        "Trả về JSON:\n"
        "{{"
        '"mini_message":"<1 câu key insight>",'
        '"key_actions":["<hành động 1>","<hành động 2>","<hành động 3>"],'
        '"next_steps":"<bước tiếp theo cụ thể>"'
        "}}\n"
        "Focus vào bước tiếp theo thực tế. Chỉ trả JSON, không thêm text."
    )

    def __init__(self) -> None:
        self._sessions: Dict[str, Dict[str, _SessionCard]] = {}
        self._revealed: Dict[str, set[str]] = {}
        self._reading_ids: Dict[str, int] = {}  # Map session_id -> reading_id
        self._spread_metadata: Dict[str, dict] = {}  # Map session_id -> spread metadata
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
        user_id: Optional[int] = None,
    ) -> Tuple[str, List[_SessionCard], dict]:
        """
        Create a session of cards for ONE chosen spread.
        - Requires either spread_id (known spread) or spread_object (custom spread from LLM).
        - Does NOT call suggest_spreads (user should call /suggest-spreads first).
        Returns (session_id, session_cards, spread_used)
        """
        logger.info(
            f"User {user_id} creating cards: question={question}, deck_id={deck_id}, spread_id={spread_id}"
        )

        try:
            res = await db.execute(select(Card).where(Card.deck_id == deck_id))
            deck_cards: List[Card] = list(res.scalars().all())
            if not deck_cards:
                raise ValueError("No cards found for this deck")

            spread_used: Optional[dict] = None

            # ✅ PRIORITY: If spread_id provided, use directly (known spread)
            if spread_id and spread_id in self.spread_index:
                s = self.spread_index[spread_id]
                spread_used = {
                    "id": s["id"],
                    "name": s["name"],
                    "description": s["description"],
                    "positions": s["positions"],
                }
                logger.debug(f"Using known spread_id: {spread_id}")

            # ✅ FALLBACK: If spread_object provided, validate and use it
            elif spread_object:
                validated = self._validate_and_normalize_spread(spread_object)
                if not validated:
                    raise ValueError(
                        "Invalid spread_object: must have id, name, description, positions (1-7)"
                    )
                spread_used = validated
                logger.debug(f"Using custom spread_object: {validated['id']}")

            # ❌ ERROR: Neither spread_id nor spread_object provided
            else:
                raise ValueError(
                    "Must provide either spread_id (known spread) or spread_object (custom). "
                    "Call /suggest-spreads first to get options."
                )

            positions = spread_used["positions"]
            k = len(positions)

            if k > len(deck_cards):
                raise ValueError(
                    f"Not enough cards in deck ({len(deck_cards)}) for {k} positions"
                )

            rnd = random.Random(seed) if seed is not None else random
            chosen_cards = rnd.sample(deck_cards, k)

            session_id = str(uuid4())
            session_cards: List[_SessionCard] = []

            # Create _SessionCard WITHOUT content (generated on reveal)
            for dc, pos in zip(chosen_cards, positions):
                is_reversed = rnd.random() < reversed_probability
                sc = _SessionCard(
                    id=str(uuid4()),
                    title=dc.name,
                    deck_card_id=dc.id,
                    image_url=getattr(dc, "image_url", None),
                    position=pos,
                    content="",
                    reversed=is_reversed,
                )
                session_cards.append(sc)

            logger.debug(f"Session cards created: {len(session_cards)} cards")

            # Register session
            self._sessions[session_id] = {c.id: c for c in session_cards}
            self._revealed[session_id] = set()

            # Store spread metadata for reveal_card context
            self._spread_metadata[session_id] = {
                "name": spread_used.get("name", ""),
                "description": spread_used.get("description", ""),
                "card_count": len(spread_used["positions"]),
            }

            # Persist Reading record
            reading = Reading(
                user_id=user_id,
                spread=spread_used["name"],
                deck_id=deck_id,
                question=question,
                reading_text="",
                created_at=datetime.now(timezone.utc).replace(tzinfo=None),
            )
            db.add(reading)
            await db.commit()
            await db.refresh(reading)
            self._reading_ids[session_id] = reading.id

            logger.info(
                f"Created session {session_id} with {len(session_cards)} cards (spread: {spread_used['id']})"
            )
            return session_id, session_cards, spread_used

        except Exception as e:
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
        """
        Reveal card: generate content ONLY when user clicks.
        """
        logger.info(
            f"User {user_id} revealing card {session_card_id} in session {session_id}"
        )

        try:
            session = self._sessions.get(session_id)
            if not session:
                raise KeyError("Session not found")

            card = session.get(session_card_id)
            if not card:
                raise KeyError("Card not found in session")

            # ✅ Generate content only if empty
            if not card.content:
                logger.debug(f"Generating content for card {session_card_id}")

                # Get reading context
                reading_id = self._reading_ids.get(session_id)
                reading_query = select(Reading).where(Reading.id == reading_id)
                reading_result = await db.execute(reading_query)
                reading = reading_result.scalar_one_or_none()

                # Get spread metadata for better context
                spread_meta = self._spread_metadata.get(session_id, {})
                spread_name = spread_meta.get("name", "")

                # Build prompt with card title and reversed status
                orientation = "đảo ngược" if card.reversed else "bình thường"
                msg = self.CARD_MESSAGE_TEMPLATE.format(
                    position=card.position,
                    card_title=card.title,
                    orientation=orientation,
                    spread_name=spread_name,
                    question=reading.question if reading else "",
                )

                # Call LLM for content only
                if self._client:
                    try:
                        resp = self._client.chat.completions.create(
                            model=self._model,
                            temperature=0.6,
                            max_tokens=150,  # ✅ Reduced from 200
                            messages=[
                                {
                                    "role": "system",
                                    "content": "Bạn là Oracle Tarot ngắn gọn, không thêm JSON.",
                                },
                                {"role": "user", "content": msg},
                            ],
                        )
                        content = (resp.choices[0].message.content or "").strip()
                    except Exception as e:
                        logger.warning(f"LLM call failed, using mock: {e}")
                        content = self.llm.complete(msg)
                else:
                    content = self.llm.complete(msg)

                card.content = content
                logger.debug(f"Generated content: {content[:50]}...")

            # Mark as revealed
            self._revealed[session_id].add(session_card_id)

            # Persist ReadingCard
            reading_id = self._reading_ids.get(session_id)
            if reading_id:
                reading_card = ReadingCard(
                    reading_id=reading_id,
                    card_id=card.deck_card_id,
                    position=card.position,
                    reversed=card.reversed,
                    content=card.content,
                )
                db.add(reading_card)
                await db.commit()
                logger.debug(f"Persisted ReadingCard for position {card.title}")

            return card

        except Exception as e:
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
                reading_id = None

            return recommendations, cautions, energy_alignment, reading_id
        except Exception as e:
            traceback.print_exc()
            logger.error(f"Error in recommendations: {e}", exc_info=True)
            raise

    async def suggest_clarify_questions(
        self,
        original_question: str,
        original_reading_text: str,
        max_questions: int = 4,
    ) -> List[str]:
        """
        Suggest clarifying questions based on original question and reading.
        Returns 4 focused questions.
        """
        try:
            user_prompt = self.SUGGEST_CLARIFY_QUESTIONS_TEMPLATE.format(
                original_question=original_question,
                reading_text=original_reading_text[:500],  # Limit to 500 chars
            )

            data = self._call_llm_json(
                system="Trả lời CHỈ JSON hợp lệ.",
                user=user_prompt,
                max_tokens=300,
                temp=0.5,
            )

            if isinstance(data, dict):
                questions = data.get("questions", [])
                if isinstance(questions, list):
                    return [q for q in questions if isinstance(q, str)][:max_questions]

            # Fallback questions
            logger.debug("Using fallback clarify questions")
            return [
                "Điều gì đang ngăn cản tôi thấy rõ tình huống này?",
                "Tôi cần làm gì để align với năng lượng hiện tại?",
                "Bước tiếp theo cụ thể nhất tôi nên làm là gì?",
                "Điều gì tôi đang bỏ lỡ trong reading này?",
            ]
        except Exception as e:
            logger.error(f"Error in suggest_clarify_questions: {e}")
            return [
                "Điều gì đang ngăn cản tôi thấy rõ tình huống này?",
                "Tôi cần làm gì để align với năng lượng hiện tại?",
                "Bước tiếp theo cụ thể nhất tôi nên làm là gì?",
                "Điều gì tôi đang bỏ lỡ trong reading này?",
            ]

    async def suggest_clarify_spreads(
        self,
        original_question: str,
        clarification_question: str,
        parent_synthesis: Optional[str] = None,
    ) -> List[dict]:
        """
        Suggest 1-2 spreads optimized for clarification.
        Returns spreads with explanation of why they fit.
        """
        try:
            user_prompt = self.SUGGEST_CLARIFY_SPREAD_TEMPLATE.format(
                original_question=original_question,
                clarification_question=clarification_question,
                synthesis_summary=parent_synthesis,
            )

            logger.debug(f"Clarify spread prompt: {user_prompt}")

            data = self._call_llm_json(
                system="Trả lời CHỈ JSON hợp lệ.",
                user=user_prompt,
                max_tokens=400,
                temp=0.3,
            )

            logger.debug(f"Clarify spread LLM response: {data}, type: {type(data)}")

            normalized = []
            if isinstance(data, dict):
                raw_spreads = data.get("spreads", [])
                reason = data.get("reason", "")

                if isinstance(raw_spreads, list):
                    for s in raw_spreads:
                        ns = self._validate_and_normalize_spread(s)
                        if ns:
                            ns["reason"] = reason
                            normalized.append(ns)
                        if len(normalized) >= 2:
                            break

            if normalized:
                return normalized

            # Fallback: suggest clarity-three spread
            logger.debug("Using fallback clarify spread")
            clarity_spread = self.spread_index.get("clarity-three", {}).copy()
            clarity_spread["reason"] = "Để làm rõ bản chất, hành động và kết quả"
            return [clarity_spread]

        except Exception as e:
            logger.error(f"Error in suggest_clarify_spreads: {e}")
            clarity_spread = self.spread_index.get("clarity-three", {}).copy()
            clarity_spread["reason"] = "Để làm rõ bản chất, hành động và kết quả"
            return [clarity_spread]

    async def get_clarification_thread(
        self,
        db: AsyncSession,
        original_reading_id: int,
    ) -> dict:
        """
        Retrieve full clarification thread: original + all clarifications.
        """
        try:
            # Get original reading
            original = await db.get(Reading, original_reading_id)
            if not original:
                raise ValueError("Original reading not found")

            # Get all child readings (clarifications)
            child_query = (
                select(Reading)
                .where(Reading.parent_reading_id == original_reading_id)
                .order_by(Reading.created_at.asc())
            )
            child_result = await db.execute(child_query)
            children = list(child_result.scalars().all())

            thread_items = []

            # Add original
            thread_items.append(
                {
                    "reading_id": original.id,
                    "round_number": 0,
                    "question": original.question,
                    "clarification_question": None,
                    "spread_name": original.spread,
                    "created_at": original.created_at,
                }
            )

            # Add clarifications
            for idx, child in enumerate(children, start=1):
                thread_items.append(
                    {
                        "reading_id": child.id,
                        "round_number": idx,
                        "question": child.question,
                        "clarification_question": child.clarification_question,
                        "spread_name": child.spread,
                        "created_at": child.created_at,
                    }
                )

            return {
                "original_reading_id": original_reading_id,
                "thread": thread_items,
                "clarifications_count": len(children),
            }
        except Exception as e:
            logger.error(f"Error in get_clarification_thread: {e}")
            raise

    async def get_clarification_synthesis(
        self,
        db: AsyncSession,
        parent_reading_id: int,
        clarification_reading_id: int,
        include_parent_context: bool = True,
    ) -> dict:
        """
        Generate synthesis comparing parent and clarification readings.
        """
        try:
            parent = await db.get(Reading, parent_reading_id)
            clarification = await db.get(Reading, clarification_reading_id)

            if not parent or not clarification:
                raise ValueError("Reading not found")

            # Extract key points from reading texts
            parent_summary = parent.reading_text[:300] if parent.reading_text else ""
            clarify_summary = (
                clarification.reading_text[:300] if clarification.reading_text else ""
            )

            user_prompt = self.CLARIFICATION_SYNTHESIS_TEMPLATE.format(
                original_question=parent.question,
                clarification_question=clarification.clarification_question
                or clarification.question,
                parent_synthesis=parent_summary,
                clarification_synthesis=clarify_summary,
            )

            data = self._call_llm_json(
                system="Trả lời CHỈ JSON hợp lệ.",
                user=user_prompt,
                max_tokens=350,
                temp=0.4,
            )

            if isinstance(data, dict):
                return {
                    "mini_message": data.get("mini_message", ""),
                    "key_actions": data.get("key_actions", []),
                    "next_steps": data.get("next_steps", ""),
                }

            # Fallback
            return {
                "mini_message": "Clarification đã giúp bạn nhìn rõ hơn. Hãy hành động dựa trên insight mới.",
                "key_actions": ["Suy ngẫm", "Hành động nhỏ", "Quan sát kết quả"],
                "next_steps": "Tiếp tục theo dõi năng lượng này.",
            }
        except Exception as e:
            logger.error(f"Error in get_clarification_synthesis: {e}")
            raise


# Create singleton service
agent_service = AgentService()
