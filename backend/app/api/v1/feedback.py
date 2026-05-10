from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
import logging

from app.db.models import get_db
from app.models.feedback import Feedback
from app.core.security import get_current_user_id

logger = logging.getLogger(__name__)

router = APIRouter()


class FeedbackContext(BaseModel):
    screen: Optional[str] = None
    action: Optional[str] = None
    timestamp: str
    userAgent: str
    viewport: Optional[str] = None


class FeedbackCreate(BaseModel):
    type: str  # 'bug', 'feature', 'general', 'positive'
    message: str
    email: Optional[EmailStr] = None
    context: FeedbackContext


class FeedbackResponse(BaseModel):
    id: int
    type: str
    message: str
    email: Optional[str]
    user_id: Optional[int]
    created_at: datetime
    status: str

    class Config:
        from_attributes = True


@router.post("", response_model=FeedbackResponse, status_code=201)
async def create_feedback(
    feedback_data: FeedbackCreate,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
):
    """
    Create new feedback entry.
    Can be submitted by authenticated or anonymous users.
    """
    try:
        # Validate feedback type
        valid_types = ["bug", "feature", "general", "positive"]
        if feedback_data.type not in valid_types:
            raise HTTPException(status_code=400, detail="Invalid feedback type")

        # Validate message length
        if len(feedback_data.message.strip()) < 10:
            raise HTTPException(
                status_code=400, detail="Message too short (min 10 characters)"
            )

        # Create feedback entry
        feedback = Feedback(
            type=feedback_data.type,
            message=feedback_data.message.strip(),
            email=feedback_data.email,
            user_id=user_id,
            context={
                "screen": feedback_data.context.screen,
                "action": feedback_data.context.action,
                "timestamp": feedback_data.context.timestamp,
                "userAgent": feedback_data.context.userAgent,
                "viewport": feedback_data.context.viewport,
            },
            status="new",  # Default status
        )

        db.add(feedback)
        await db.commit()
        await db.refresh(feedback)

        logger.info(
            f"Feedback created: ID={feedback.id}, Type={feedback.type}, User={user_id if user_id else 'anonymous'}"
        )

        return feedback

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating feedback: {str(e)}")
        await db.rollback()
        raise HTTPException(status_code=500, detail="Failed to submit feedback")


@router.get("/admin", response_model=list[FeedbackResponse])
async def get_all_feedback(
    status: Optional[str] = None,
    type: Optional[str] = None,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),  # Add admin check here
):
    """
    Get all feedback (admin only).
    Filter by status and/or type.
    """
    # TODO: Add admin role check
    query = select(Feedback)

    if status:
        query = query.where(Feedback.status == status)

    if type:
        query = query.where(Feedback.type == type)

    query = query.order_by(Feedback.created_at.desc()).limit(limit)
    result = await db.execute(query)
    feedbacks = result.scalars().all()

    return feedbacks
