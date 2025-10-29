from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from app.ai.tarot_agent import generate_reading


router = APIRouter()


class DrawRequest(BaseModel):
    user_id: Optional[int]
    deck: Optional[str] = "rider_waite"
    spread: str  # "single", "three", "daily"
    seed: Optional[int] = None
    prompt_overrides: Optional[str] = None


class DrawResponse(BaseModel):
    reading_text: str
    cards: List[dict]


@router.post("/draw", response_model=DrawResponse)
async def draw(request: DrawRequest):
    try:
        reading = await generate_reading(request.dict())
        return DrawResponse(**reading)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{reading_id}")
async def get_reading(reading_id: int):
    # stub: fetch from DB
    return {"id": reading_id, "reading_text": "(stored reading)"}
