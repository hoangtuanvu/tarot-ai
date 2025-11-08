from typing import Optional
from datetime import date, datetime
import re

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel, Field, field_validator

from app.db.models import get_db
from app.core.security import get_current_user_id
from app.services.numerology import NumerologyService
from app.services.ai_numerology import AINumerologyService

router = APIRouter()

# ==================== Request/Response Models ====================


class NumerologyProfileCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=255)
    birth_date: date

    @field_validator("full_name")
    def validate_name(cls, v):
        if not re.match(r"^[a-zA-ZÀ-ỹ\s]+$", v):
            raise ValueError("Tên chỉ được chứa chữ cái và khoảng trắng")
        return v.strip()


class NumerologyProfileResponse(BaseModel):
    id: int
    full_name: str
    birth_date: date
    life_path_number: int
    destiny_number: int
    soul_number: int
    personality_number: int
    created_at: datetime
    updated_at: datetime


class DailyReadingResponse(BaseModel):
    id: int
    reading_date: date
    personal_day_number: int
    personal_month_number: int
    personal_year_number: int

    # Day insights
    day_insight: Optional[str]
    day_journal_prompt: Optional[str]
    day_tarot_question: Optional[str]
    day_primary_action: Optional[str]

    # Month insights
    month_insight: Optional[str]
    month_tarot_suggestion: Optional[str]
    month_journal_prompts: Optional[list]

    # Year insight
    year_insight: Optional[str]


class FullNumerologyResponse(BaseModel):
    profile: NumerologyProfileResponse
    today_reading: DailyReadingResponse


class NumerologyActionCreate(BaseModel):
    reading_id: int
    action_type: str
    action_context: str


# ==================== Endpoints ====================


@router.post("/profile", response_model=NumerologyProfileResponse)
async def create_or_update_profile(
    data: NumerologyProfileCreate,
    user_id: Optional[int] = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """
    Create or update user's numerology profile.
    Calculates all core numbers from name and birthdate.
    Only deletes existing daily reading if data actually changed.
    """
    try:
        numerology_service = NumerologyService(db)

        # Check if profile exists
        existing_profile = await numerology_service.get_profile(user_id)

        # Check if data actually changed
        data_changed = False
        if existing_profile:
            # Compare name and birth date
            if (
                existing_profile.full_name != data.full_name.strip()
                or existing_profile.birth_date != data.birth_date
            ):
                data_changed = True

        # Create or update profile
        profile = await numerology_service.create_or_update_profile(
            user_id=user_id,
            full_name=data.full_name,
            birth_date=data.birth_date,
        )

        # Only delete today's reading if data actually changed
        # This forces regeneration with new data
        if data_changed:
            today = date.today()
            await numerology_service.delete_reading(user_id, today)

        return profile
    except Exception as e:
        import traceback

        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Không thể tạo hồ sơ: {str(e)}",
        )


@router.get("/profile", response_model=Optional[NumerologyProfileResponse])
async def get_profile(
    user_id: Optional[int] = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Get user's numerology profile if exists."""
    numerology_service = NumerologyService(db)
    profile = await numerology_service.get_profile(user_id)
    return profile


@router.get("/reading/today", response_model=DailyReadingResponse)
async def get_today_reading(
    user_id: Optional[int] = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """
    Get today's numerology reading.
    Generates AI insights if not exists or outdated.
    """
    numerology_service = NumerologyService(db)
    ai_service = AINumerologyService(db)

    # Check if profile exists
    profile = await numerology_service.get_profile(user_id)
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vui lòng tạo hồ sơ thần số học trước",
        )

    # Get or generate today's reading
    today = date.today()
    reading = await numerology_service.get_reading(user_id, today)

    if not reading:
        # Calculate numbers
        personal_day = numerology_service.calculate_personal_day(
            profile.birth_date, today
        )
        personal_month = numerology_service.calculate_personal_month(
            profile.birth_date, today
        )
        personal_year = numerology_service.calculate_personal_year(
            profile.birth_date, today
        )

        # Generate AI insights
        insights = await ai_service.generate_daily_insights(
            user_id=user_id,
            life_path_number=profile.life_path_number,
            personal_day=personal_day,
            personal_month=personal_month,
            personal_year=personal_year,
        )

        # Save reading
        reading = await numerology_service.create_reading(
            user_id=user_id,
            reading_date=today,
            personal_day_number=personal_day,
            personal_month_number=personal_month,
            personal_year_number=personal_year,
            **insights,
        )

    return reading


@router.get("/full", response_model=FullNumerologyResponse)
async def get_full_numerology(
    user_id: Optional[int] = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Get complete numerology data: profile + today's reading."""
    numerology_service = NumerologyService(db)

    profile = await numerology_service.get_profile(user_id)
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vui lòng tạo hồ sơ thần số học trước",
        )

    # Get today's reading (will trigger AI generation if needed)
    reading = await get_today_reading(user_id, db)

    return {"profile": profile, "today_reading": reading}


@router.post("/action")
async def track_action(
    data: NumerologyActionCreate,
    user_id: Optional[int] = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Track when user performs action from numerology suggestion."""
    numerology_service = NumerologyService(db)

    try:
        await numerology_service.track_action(
            user_id=user_id,
            reading_id=data.reading_id,
            action_type=data.action_type,
            action_context=data.action_context,
        )
        return {"message": "Action tracked successfully"}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Không thể lưu hành động: {str(e)}",
        )
