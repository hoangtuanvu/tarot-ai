from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from loguru import logger
from typing import Optional
from pathlib import Path
from functools import lru_cache
import re

from app.db.models import get_db
from app.core.config import settings
from app.core.security import get_current_user_id
from app.schemas.agent import (
    QuestionRequest,
    CardsResponse,
    CardPreview,
    CardDetail,
    RecommendationResponse,
    SuggestedSpread,
    SuggestSpreadsRequest,
    SuggestSpreadsResponse,
    SuggestClarifyQuestionsRequest,
    SuggestClarifyQuestionsResponse,
    SuggestClarifySpreadsRequest,
    SuggestClarifySpreadsResponse,
    ClarificationThreadResponse,
    ClarificationSynthesisRequest,
    ClarificationSynthesisResponse,
    SuggestedQuestionsResponse,
)
from app.models.reading import Reading
from app.services.agent_service import agent_service


router = APIRouter()


def _images_root_candidates() -> list[Path]:
    return [
        Path("/app/frontend_images/cards/rws"),
        Path(__file__).resolve().parents[4] / "frontend" / "images" / "cards" / "rws",
    ]


@lru_cache(maxsize=1)
def _legacy_image_map() -> dict[str, str]:
    mapping: dict[str, str] = {}
    suit_map = {
        "cups": "C",
        "swords": "S",
        "wands": "W",
        "pents": "P",
        "pentacles": "P",
    }
    rank_alias = {
        "01": "Ace",
        "11": "Page",
        "12": "Knight",
        "13": "Queen",
        "14": "King",
    }

    for image_dir in _images_root_candidates():
        if not (image_dir.exists() and image_dir.is_dir()):
            continue

        found_any = False
        for asset in image_dir.glob("*.jpg"):
            found_any = True
            filename = asset.name

            if filename.startswith("330px-RWS_Tarot_"):
                major_match = re.match(r"^330px-RWS_Tarot_(\d{2})_.*\.jpg$", filename)
                if major_match:
                    mapping[f"M_{major_match.group(1)}_"] = filename
                continue

            minor_match = re.match(r"^330px-([A-Za-z]+)(\d{2})\.jpg$", filename)
            if not minor_match:
                continue

            suit_text = minor_match.group(1).lower()
            number = minor_match.group(2)
            suit_code = suit_map.get(suit_text)
            if suit_code:
                mapping[f"{suit_code}_{number}_"] = filename
                alias = rank_alias.get(number)
                if alias:
                    mapping[f"{suit_code}_{alias}_"] = filename

        if found_any:
            break

    return mapping


def _normalize_card_image_url(image_url: Optional[str]) -> Optional[str]:
    if not image_url:
        return image_url

    if image_url.startswith("http://") or image_url.startswith("https://"):
        return image_url

    path = image_url.lstrip("/")
    filename = Path(path).name

    if filename.startswith("330px-"):
        return f"images/cards/rws/{filename}"

    mapping = _legacy_image_map()
    for key_prefix, mapped_filename in mapping.items():
        if filename.startswith(key_prefix):
            return f"images/cards/rws/{mapped_filename}"

    # Last resort: serve from frontend host if available.
    return f"{settings.FRONTEND_URL.rstrip('/')}/{path}"


@router.post("/suggest-spreads", response_model=SuggestSpreadsResponse)
async def suggest_spreads(
    req: SuggestSpreadsRequest, user_id: Optional[int] = Depends(get_current_user_id)
) -> SuggestSpreadsResponse:
    """
    Suggest appropriate spreads based on the user's question.
    Uses LLM to analyze the question and recommend spreads.
    """
    try:
        spreads = await agent_service.suggest_spreads(req.question, lang=req.lang)
        spread_list = [
            SuggestedSpread(
                id=s["id"],
                name=s["name"],
                description=s["description"],
                positions=s["positions"],
                reason=s.get("reason", ""),
                card_count=len(s["positions"]),
            )
            for s in spreads
        ]

        logger.info(
            f"Suggested spreads for user {user_id}: {[s.model_dump_json() for s in spread_list]}"
        )
        return SuggestSpreadsResponse(spreads=spread_list)
    except ValueError as e:
        logger.error(f"Validation error in suggest_spreads: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Unexpected error in suggest_spreads: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to suggest spreads")


@router.get("/suggested-questions", response_model=SuggestedQuestionsResponse)
async def get_suggested_questions(
    lang: str = "en",
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
) -> SuggestedQuestionsResponse:
    """
    Return 3 personalized tarot question suggestions for the landing screen.
    Requires authentication — uses reading + journal history for personalization.
    Unauthenticated users receive generic fallback questions.
    """
    if user_id is None:
        # Anonymous user — return generic questions without hitting LLM
        generic_vi = [
            "Năng lượng của tôi hôm nay như thế nào?",
            "Tôi cần học điều gì vào lúc này?",
            "Tôi nên hòa mình với năng lượng nào?",
        ]
        generic_en = [
            "How is my energy flowing today?",
            "What do I need to learn right now?",
            "What energy should I align with?",
        ]
        return SuggestedQuestionsResponse(
            questions=generic_vi if lang == "vi" else generic_en,
            is_personalized=False,
        )

    try:
        result = await agent_service.suggest_personalized_questions(
            db=db,
            user_id=user_id,
            lang=lang,
        )
        return SuggestedQuestionsResponse(**result)
    except Exception as e:
        logger.error(f"Unexpected error in get_suggested_questions: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to suggest questions")


@router.post("/query", response_model=CardsResponse)
async def create_cards(
    req: QuestionRequest,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
) -> CardsResponse:
    try:
        logger.info(
            f"User {user_id} - Received request: question={req.question}, deck_id={req.deck_id}, spread_id={req.spread_id}, spread_object={req.spread_object}"
        )

        # Pass spread_object if provided, otherwise use spread_id
        session_id, cards, spread_used = await agent_service.create_cards_for_question(
            db=db,
            question=req.question,
            deck_id=req.deck_id,
            spread_id=req.spread_id,
            spread_object=req.spread_object,
            user_id=user_id,
            lang=req.lang,
        )

        previews = [
            CardPreview(
                id=c.id,
                title=c.title,
                position=c.position,
                deck_card_id=c.deck_card_id,
                image_url=_normalize_card_image_url(c.image_url),
                face_down=c.reversed,
            )
            for c in cards
        ]

        logger.info(
            f"User {user_id} - Created session {session_id} with {len(cards)} cards using spread {spread_used['id']}"
        )
        return CardsResponse(session_id=session_id, cards=previews)
    except ValueError as e:
        logger.error(f"Validation error in create_cards: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Unexpected error in create_cards: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to create cards")


@router.get("/{session_id}/cards/{card_id}", response_model=CardDetail)
async def reveal_card(
    session_id: str,
    card_id: str,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
) -> CardDetail:
    try:
        c = await agent_service.reveal_card(db, session_id, card_id, user_id)
        return CardDetail(
            id=c.id,
            title=c.title,
            deck_card_id=c.deck_card_id,
            image_url=_normalize_card_image_url(c.image_url),
            content=c.content,
            position=c.position,
        )
    except KeyError as e:
        logger.error(f"Card not found: {e}")
        raise HTTPException(status_code=404, detail="Card not found")
    except Exception as e:
        logger.error(f"Unexpected error in reveal_card: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to reveal card")


@router.post("/{session_id}/finalize", response_model=RecommendationResponse)
async def finalize(
    session_id: str,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
) -> RecommendationResponse:
    try:
        recommendations, cautions, energy_alignment, reading_id = (
            await agent_service.recommendations(db, session_id, user_id)
        )
        return RecommendationResponse(
            session_id=session_id,
            recommendations=recommendations,
            cautions=cautions,
            energy_alignment=energy_alignment,
            reading_id=reading_id,
        )
    except KeyError as e:
        logger.error(f"Session not found: {e}")
        raise HTTPException(status_code=404, detail="Session not found")
    except Exception as e:
        logger.error(f"Unexpected error in finalize: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to finalize reading")


@router.post(
    "/suggest-clarify-questions", response_model=SuggestClarifyQuestionsResponse
)
async def suggest_clarify_questions(
    req: SuggestClarifyQuestionsRequest,
    user_id: Optional[int] = Depends(get_current_user_id),
) -> SuggestClarifyQuestionsResponse:
    """
    Suggest clarifying questions based on original reading.
    """
    try:
        questions = await agent_service.suggest_clarify_questions(
            original_question=req.original_question,
            original_reading_text=req.original_reading_text,
        )
        return SuggestClarifyQuestionsResponse(questions=questions)
    except Exception as e:
        logger.error(f"Error in suggest_clarify_questions: {e}")
        raise HTTPException(status_code=500, detail="Failed to suggest questions")


@router.post("/suggest-clarify-spreads", response_model=SuggestClarifySpreadsResponse)
async def suggest_clarify_spreads(
    req: SuggestClarifySpreadsRequest,
    user_id: Optional[int] = Depends(get_current_user_id),
) -> SuggestClarifySpreadsResponse:
    """
    Suggest spreads optimized for clarification.
    """
    try:
        spreads = await agent_service.suggest_clarify_spreads(
            original_question=req.original_question,
            clarification_question=req.clarification_question,
            parent_synthesis=req.current_synthesis,
        )

        spread_list = [
            SuggestedSpread(
                id=s["id"],
                name=s["name"],
                description=s["description"],
                positions=s["positions"],
                reason=s.get("reason", ""),
                card_count=len(s["positions"]),
            )
            for s in spreads
        ]

        return SuggestClarifySpreadsResponse(spreads=spread_list)
    except Exception as e:
        logger.error(f"Error in suggest_clarify_spreads: {e}")
        raise HTTPException(status_code=500, detail="Failed to suggest spreads")


@router.get(
    "/readings/{reading_id}/clarification-thread",
    response_model=ClarificationThreadResponse,
)
async def get_clarification_thread(
    reading_id: int,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
) -> ClarificationThreadResponse:
    """
    Retrieve full clarification thread for a reading.
    """
    try:
        thread_data = await agent_service.get_clarification_thread(db, reading_id)
        return ClarificationThreadResponse(**thread_data)
    except Exception as e:
        logger.error(f"Error in get_clarification_thread: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve thread")


@router.post("/readings/{parent_id}/clarify", response_model=CardsResponse)
async def create_clarification_reading(
    parent_id: int,
    req: QuestionRequest,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
) -> CardsResponse:
    """
    Create a clarification reading linked to parent.
    Similar to /query but with parent tracking.
    """
    try:
        # Get parent reading
        parent = await db.get(Reading, parent_id)
        if not parent:
            raise ValueError("Parent reading not found")

        # For clarification readings, default to "clarity-three" spread if none provided.
        # The frontend may not pass spread_id/spread_object when clarifying, so we resolve here.
        spread_id = req.spread_id
        spread_object = req.spread_object
        if not spread_id and not spread_object:
            # Prefer the dedicated clarification spread; fall back to "single-card"
            spread_id = (
                "clarity-three"
                if "clarity-three" in agent_service.spread_index
                else "single-card"
            )
            logger.info(
                f"No spread provided for clarification reading {parent_id}; "
                f"defaulting to spread_id='{spread_id}'"
            )

        # Create new reading with clarification context
        session_id, cards, spread_used = await agent_service.create_cards_for_question(
            db=db,
            question=req.question,
            deck_id=req.deck_id,
            spread_id=spread_id,
            spread_object=spread_object,
            user_id=user_id,
            lang=req.lang,
        )

        # Get the reading just created and update it
        reading_query = (
            select(Reading)
            .where(Reading.user_id == user_id)
            .order_by(Reading.created_at.desc())
            .limit(1)
        )
        reading_result = await db.execute(reading_query)
        new_reading = reading_result.scalar_one_or_none()

        if new_reading:
            new_reading.parent_reading_id = parent_id
            new_reading.clarification_question = req.question
            await db.commit()

        previews = [
            CardPreview(
                id=c.id,
                title=c.title,
                position=c.position,
                deck_card_id=c.deck_card_id,
                image_url=_normalize_card_image_url(c.image_url),
                face_down=c.reversed,
            )
            for c in cards
        ]

        return CardsResponse(session_id=session_id, cards=previews)
    except Exception as e:
        logger.error(f"Error in create_clarification_reading: {e}")
        raise HTTPException(status_code=500, detail="Failed to create clarification")


@router.post(
    "/readings/{reading_id}/clarification-synthesis",
    response_model=ClarificationSynthesisResponse,
)
async def get_clarification_synthesis(
    reading_id: int,
    req: ClarificationSynthesisRequest,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
) -> ClarificationSynthesisResponse:
    """
    Generate synthesis for clarification reading.
    """
    try:
        result = await agent_service.get_clarification_synthesis(
            db=db,
            parent_reading_id=req.parent_reading_id,
            clarification_reading_id=req.clarification_reading_id,
            include_parent_context=req.include_parent_context,
        )
        return ClarificationSynthesisResponse(**result)
    except Exception as e:
        logger.error(f"Error in get_clarification_synthesis: {e}")
        raise HTTPException(status_code=500, detail="Failed to get synthesis")
