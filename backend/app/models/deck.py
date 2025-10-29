import datetime
import uuid

from sqlalchemy import (
    Column,
    String,
    Text,
    JSON,
    ForeignKey,
    Boolean,
    DateTime,
    Integer,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base


class Deck(Base):
    __tablename__ = "decks"

    id = Column(Integer, primary_key=True, autoincrement=True)
    slug = Column(String, unique=True, nullable=False)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    deck_metadata = Column(JSON, nullable=True)

    # Optional helpful fields
    cover_image_url = Column(String, nullable=True)  # path to deck cover image
    is_public = Column(
        Boolean, nullable=False, default=True
    )  # if you plan to share multiple decks
    created_at = Column(
        DateTime(timezone=True), nullable=False, default=datetime.datetime.utcnow
    )
    updated_at = Column(
        DateTime(timezone=True), nullable=True, onupdate=datetime.datetime.utcnow
    )
