from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel


class CommunityReactionCreate(BaseModel):
    reaction_type: str  # 'love', 'support', 'healing', 'strength', 'gratitude'
    is_anonymous: bool = True


class CommunityReactionResponse(BaseModel):
    id: int
    reaction_type: str
    is_anonymous: bool
    created_at: datetime

    class Config:
        from_attributes = True


class CommunityCommentCreate(BaseModel):
    content: str
    is_anonymous: bool = True


class CommunityCommentResponse(BaseModel):
    id: int
    content: str
    is_anonymous: bool
    pseudonym: Optional[str]
    user_name: Optional[str] = None
    is_approved: bool
    created_at: datetime

    class Config:
        from_attributes = True


class CommunityPostCreate(BaseModel):
    title: Optional[str] = None
    content: str
    post_type: str
    mood: Optional[str] = None
    category: Optional[str] = None
    is_anonymous: bool = True
    tags: Optional[List[str]] = None
    images: Optional[List[str]] = None

    class Config:
        from_attributes = True


class CommunityPostResponse(BaseModel):
    id: int
    post_type: str
    title: Optional[str]
    content: str
    is_anonymous: bool
    pseudonym: Optional[str]
    user_name: Optional[str] = None
    category: Optional[str]
    mood: Optional[str]
    tags: Optional[List[str]]
    images: Optional[List[str]]
    reaction_count: int
    comment_count: int
    created_at: datetime
    reactions: List[CommunityReactionResponse] = []
    comments: List[CommunityCommentResponse] = []

    class Config:
        from_attributes = True


class CommunityPostFeed(BaseModel):
    posts: List[CommunityPostResponse]
    total_count: int
    page: int
    page_size: int


class CommunityChallengeResponse(BaseModel):
    id: int
    title: str
    description: str
    emoji: Optional[str]
    challenge_type: str
    duration_days: int
    start_date: datetime
    end_date: datetime
    daily_prompt: Optional[str]
    participant_count: int
    created_at: datetime

    class Config:
        from_attributes = True


class ChallengeProgressResponse(BaseModel):
    challenge_id: int
    days_completed: int
    is_completed: bool
    joined_date: datetime

    class Config:
        from_attributes = True


class SavedPostResponse(BaseModel):
    id: int
    post_id: int
    saved_at: datetime
    post: CommunityPostResponse

    class Config:
        from_attributes = True
