from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, Field


LanguageCode = Literal["vi", "en"]


class ArticleUpsertRequest(BaseModel):
    slug: str = Field(min_length=3, max_length=255)
    category: str = Field(min_length=2, max_length=100)
    cover_image_url: Optional[str] = None

    title_vi: str = Field(min_length=1, max_length=500)
    title_en: str = Field(min_length=1, max_length=500)
    excerpt_vi: str = Field(min_length=1)
    excerpt_en: str = Field(min_length=1)
    content_vi: str = Field(min_length=1)
    content_en: str = Field(min_length=1)

    read_time_minutes: Optional[int] = Field(default=None, ge=1, le=180)
    is_featured: bool = False
    is_published: bool = False


class ArticleAdminResponse(BaseModel):
    id: int
    slug: str
    category: str
    cover_image_url: Optional[str]

    title_vi: str
    title_en: str
    excerpt_vi: str
    excerpt_en: str
    content_vi: str
    content_en: str

    read_time_minutes: Optional[int]
    is_featured: bool
    is_published: bool
    published_at: Optional[datetime]
    created_by: Optional[int]
    updated_by: Optional[int]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ArticlePublicResponse(BaseModel):
    id: int
    slug: str
    category: str
    cover_image_url: Optional[str]
    title: str
    excerpt: str
    content: str
    read_time_minutes: Optional[int]
    is_featured: bool
    published_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime


class ArticlePublicListResponse(BaseModel):
    items: List[ArticlePublicResponse]
    total: int
    limit: int
    offset: int


class ArticleImageUploadResponse(BaseModel):
    image_url: str
