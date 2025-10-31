from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from loguru import logger
import traceback

from app.db.models import get_db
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
)
from app.services.agent_service import agent_service
from typing import Optional

router = APIRouter()


@router.post("/suggest-spreads", response_model=SuggestSpreadsResponse)
async def suggest_spreads(
    req: SuggestSpreadsRequest, user_id: Optional[int] = Depends(get_current_user_id)
) -> SuggestSpreadsResponse:
    """
    Suggest appropriate spreads based on the user's question.
    Uses LLM to analyze the question and recommend spreads.
    """
    try:
        spreads = await agent_service.suggest_spreads(req.question)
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
        )

        previews = [
            CardPreview(
                id=c.id,
                title=c.title,
                position=c.position,
                deck_card_id=c.deck_card_id,
                image_url=c.image_url,
                face_down=True,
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
            image_url=c.image_url,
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
        recommendations, cautions, energy_alignment = (
            await agent_service.recommendations(db, session_id, user_id)
        )
        return RecommendationResponse(
            session_id=session_id,
            recommendations=recommendations,
            cautions=cautions,
            energy_alignment=energy_alignment,
        )
    except KeyError as e:
        logger.error(f"Session not found: {e}")
        raise HTTPException(status_code=404, detail="Session not found")
    except Exception as e:
        logger.error(f"Unexpected error in finalize: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to finalize reading")
