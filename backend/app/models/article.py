from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text

from app.db.base import Base


class Article(Base):
    __tablename__ = "articles"

    id = Column(Integer, primary_key=True, autoincrement=True)
    slug = Column(String(255), unique=True, nullable=False, index=True)
    category = Column(String(100), nullable=False, index=True)
    cover_image_url = Column(String(1024), nullable=True)

    title_vi = Column(String(500), nullable=False)
    title_en = Column(String(500), nullable=False)
    excerpt_vi = Column(Text, nullable=False)
    excerpt_en = Column(Text, nullable=False)
    content_vi = Column(Text, nullable=False)
    content_en = Column(Text, nullable=False)

    read_time_minutes = Column(Integer, nullable=True)
    is_featured = Column(Boolean, nullable=False, default=False)
    is_published = Column(Boolean, nullable=False, default=False)
    published_at = Column(DateTime, nullable=True)

    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    updated_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
