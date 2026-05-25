from typing import Optional
from datetime import date, datetime
import re

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from pydantic import BaseModel, Field, field_validator
from typing import List

from app.db.models import get_db
from app.core.security import get_current_user_id
from app.core.user_time import get_user_today
from app.services.numerology import NumerologyService
from app.services.ai_numerology import AINumerologyService
from app.services.compatibility import CompatibilityService
from app.models.numerology import CompatibilityReading
from app.models.compatibility_share import CompatibilityShare
from app.schemas.compatibility_share import (
    ShareLinkResponse,
    SharedCompatibilityResponse,
)
from app.core.config import settings
from app.core.logger import logger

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


class CompatibilityCalculateRequest(BaseModel):
    relationship_type: str = Field(
        ..., pattern="^(crush|partner|friend|family|colleague)$"
    )
    their_birth_date: date
    language: Optional[str] = Field("vi", description="UI language from i18n")

    @field_validator("language", mode="before")
    @classmethod
    def normalize_language(cls, v: object) -> str:
        """Normalize locale codes like 'en-US', 'zh-Hans' to base language codes."""
        if not isinstance(v, str) or not v:
            return "vi"
        base = v.split("-")[0].lower()
        supported = {"vi", "en", "es", "fr", "zh", "ja", "ko"}
        return base if base in supported else "vi"

    @field_validator("their_birth_date")
    def validate_birth_date(cls, v):
        if v > date.today():
            raise ValueError("Ngày sinh không thể ở tương lai")
        # Must be at least 1 year old
        if v > date.today().replace(year=date.today().year - 1):
            raise ValueError("Ngày sinh không hợp lệ")
        return v


class CompatibilityReadingResponse(BaseModel):
    id: int
    relationship_type: str
    their_birth_date: date
    their_life_path_number: int
    your_life_path_number: int
    compatibility_score: int

    # AI-generated insights
    energy_explanation: Optional[str]
    core_strength: Optional[str]
    growth_area: Optional[str]
    personal_message: Optional[str]

    created_at: datetime


class CompatibilityHistoryItem(BaseModel):
    id: int
    relationship_type: str
    their_life_path_number: int
    compatibility_score: int
    created_at: datetime


class CompatibilityHistoryResponse(BaseModel):
    total: int
    results: List[CompatibilityHistoryItem]


# ==================== Endpoints ====================


@router.post("/profile", response_model=NumerologyProfileResponse)
async def create_or_update_profile(
    data: NumerologyProfileCreate,
    user_id: Optional[int] = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    today: date = Depends(get_user_today),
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
    language: Optional[str] = "vi",
    user_id: Optional[int] = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    today: date = Depends(get_user_today),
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

        # Generate AI insights with language
        insights = await ai_service.generate_daily_insights(
            user_id=user_id,
            life_path_number=profile.life_path_number,
            personal_day=personal_day,
            personal_month=personal_month,
            personal_year=personal_year,
            language=language or "vi",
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
    language: Optional[str] = "vi",
    user_id: Optional[int] = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
    today: date = Depends(get_user_today),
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
    reading = await get_today_reading(language=language, user_id=user_id, db=db, today=today)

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


# ==================== Compatibility Endpoints ====================


@router.post("/compatibility", response_model=CompatibilityReadingResponse)
async def calculate_compatibility(
    data: CompatibilityCalculateRequest,
    user_id: Optional[int] = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """
    Calculate compatibility with another person.
    Generates AI insights if not cached.
    """
    try:
        numerology_service = NumerologyService(db)
        compatibility_service = CompatibilityService(db)
        ai_service = AINumerologyService(db)

        # Check if user has profile
        profile = await numerology_service.get_profile(user_id)
        if not profile:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Vui lòng tạo hồ sơ thần số học trước",
            )

        # Calculate their life path number
        their_life_path = numerology_service.calculate_life_path(data.their_birth_date)

        # Calculate compatibility score
        score = compatibility_service.calculate_score(
            profile.life_path_number, their_life_path
        )

        # Check cache first
        cached_reading = await compatibility_service.get_cached_reading(
            user_id=user_id,
            relationship_type=data.relationship_type,
            your_life_path=profile.life_path_number,
            their_life_path=their_life_path,
        )

        if cached_reading:
            return cached_reading

        # Generate AI insights
        ai_insights = await ai_service.generate_compatibility_insights(
            your_life_path=profile.life_path_number,
            their_life_path=their_life_path,
            relationship_type=data.relationship_type,
            score=score,
            language=data.language or "vi",
        )

        # Create new reading
        reading = await compatibility_service.create_reading(
            user_id=user_id,
            relationship_type=data.relationship_type,
            their_birth_date=data.their_birth_date,
            their_life_path_number=their_life_path,
            your_life_path_number=profile.life_path_number,
            compatibility_score=score,
            **ai_insights,
        )

        return reading

    except HTTPException:
        raise
    except Exception as e:
        import traceback

        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Không thể tính toán độ hợp: {str(e)}",
        )


@router.get("/compatibility/history", response_model=CompatibilityHistoryResponse)
async def get_compatibility_history(
    limit: int = 10,
    offset: int = 0,
    user_id: Optional[int] = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Get user's compatibility calculation history."""
    compatibility_service = CompatibilityService(db)

    readings, total = await compatibility_service.get_history(
        user_id=user_id, limit=limit, offset=offset
    )

    return {"total": total, "results": readings}


@router.get("/compatibility/{reading_id}", response_model=CompatibilityReadingResponse)
async def get_compatibility_reading(
    reading_id: int,
    user_id: Optional[int] = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Get specific compatibility reading by ID."""
    compatibility_service = CompatibilityService(db)

    reading = await compatibility_service.get_reading_by_id(user_id, reading_id)

    if not reading:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Không tìm thấy kết quả tính toán",
        )

    return reading


@router.delete("/compatibility/{reading_id}")
async def delete_compatibility_reading(
    reading_id: int,
    user_id: Optional[int] = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Delete a compatibility reading from history."""
    compatibility_service = CompatibilityService(db)

    deleted = await compatibility_service.delete_reading(user_id, reading_id)

    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Không tìm thấy kết quả để xóa",
        )

    return {"message": "Đã xóa kết quả thành công"}


# ==================== Share Endpoints ====================


@router.post("/compatibility/{reading_id}/share", response_model=ShareLinkResponse)
async def create_compatibility_share_link(
    reading_id: int,
    user_id: Optional[int] = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Create a shareable link for a compatibility reading"""
    logger.info(
        f"Creating share link for compatibility reading {reading_id}, user_id: {user_id}"
    )

    try:
        # Verify reading exists and user owns it
        reading_query = select(CompatibilityReading).where(
            and_(
                CompatibilityReading.id == reading_id,
                CompatibilityReading.user_id == user_id,
            )
        )
        reading_result = await db.execute(reading_query)
        reading = reading_result.scalar_one_or_none()

        if not reading:
            raise HTTPException(status_code=404, detail="Reading not found")

        # Generate unique token
        share_token = CompatibilityShare.generate_token()
        expires_at = CompatibilityShare.get_expiry_date(days=365)

        # Create share record
        share = CompatibilityShare(
            reading_id=reading_id,
            share_token=share_token,
            created_at=datetime.utcnow(),
            expires_at=expires_at,
        )

        db.add(share)
        await db.commit()
        await db.refresh(share)

        logger.info(f"Share link created successfully: {share_token}")

        return ShareLinkResponse(
            share_token=share_token,
            share_url=f"{settings.FRONTEND_URL}/app/numerology/share/{share_token}",
            expires_at=expires_at,
        )
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger.error(
            f"Error creating share link for compatibility reading {reading_id}: {str(e)}"
        )
        raise HTTPException(status_code=500, detail=str(e))


@router.get(
    "/compatibility/share/{share_token}", response_model=SharedCompatibilityResponse
)
async def get_shared_compatibility(
    share_token: str,
    db: AsyncSession = Depends(get_db),
):
    """Get a shared compatibility reading by token (public, no auth required)"""
    logger.info(f"Fetching shared compatibility with token: {share_token[:8]}...")

    try:
        # Find valid share link
        share_query = select(CompatibilityShare).where(
            and_(
                CompatibilityShare.share_token == share_token,
                CompatibilityShare.expires_at > datetime.utcnow(),
            )
        )
        share_result = await db.execute(share_query)
        share = share_result.scalar_one_or_none()

        if not share:
            raise HTTPException(
                status_code=404, detail="Share link expired or not found"
            )

        # Fetch reading
        reading_query = select(CompatibilityReading).where(
            CompatibilityReading.id == share.reading_id
        )
        reading_result = await db.execute(reading_query)
        reading = reading_result.scalar_one_or_none()

        if not reading:
            raise HTTPException(status_code=404, detail="Reading not found")

        # Increment view count
        share.view_count = (share.view_count or 0) + 1
        await db.commit()

        logger.info(
            f"Shared compatibility reading viewed: {reading.id}, views: {share.view_count}"
        )

        return SharedCompatibilityResponse(
            id=reading.id,
            relationship_type=reading.relationship_type,
            their_birth_date=reading.their_birth_date,
            their_life_path_number=reading.their_life_path_number,
            your_life_path_number=reading.your_life_path_number,
            compatibility_score=reading.compatibility_score,
            energy_explanation=reading.energy_explanation,
            core_strength=reading.core_strength,
            growth_area=reading.growth_area,
            personal_message=reading.personal_message,
            created_at=reading.created_at,
            is_shared=True,
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching shared compatibility: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
