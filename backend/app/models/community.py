from datetime import datetime
from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    Boolean,
    JSON,
    ForeignKey,
)
from sqlalchemy.orm import relationship


from app.db.base import Base


class CommunityPost(Base):
    __tablename__ = "community_posts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True, index=True)

    # Content
    post_type = Column(
        String(50), nullable=False
    )  # 'gratitude', 'journal', 'healing_journey'
    title = Column(String(255), nullable=True)
    content = Column(Text, nullable=False)

    # Anonymity & Privacy
    is_anonymous = Column(Boolean, default=True)
    pseudonym = Column(String(100), nullable=True)  # Consistent anonymous ID

    # Metadata
    category = Column(
        String(100), nullable=True
    )  # 'gratitude', 'recovery', 'reflection', etc.
    mood = Column(String(50), nullable=True)  # Emotion tag
    tags = Column(JSON, nullable=True)  # ["stress", "healing", "gratitude"]
    images = Column(JSON, nullable=True)  # ["/uploads/community/image1.png", ...]

    # Engagement
    reaction_count = Column(Integer, default=0)
    comment_count = Column(Integer, default=0)

    # Moderation
    is_approved = Column(Boolean, default=False)
    flagged_count = Column(Integer, default=0)

    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    reactions = relationship(
        "CommunityReaction", back_populates="post", cascade="all, delete-orphan"
    )
    comments = relationship(
        "CommunityComment", back_populates="post", cascade="all, delete-orphan"
    )
    saved_by = relationship(
        "SavedPost", back_populates="post", cascade="all, delete-orphan"
    )

    # user = relationship("User", foreign_keys=[user_id])


class CommunityReaction(Base):
    __tablename__ = "community_reactions"

    id = Column(Integer, primary_key=True, index=True)
    post_id = Column(
        Integer, ForeignKey("community_posts.id"), nullable=False, index=True
    )
    user_id = Column(Integer, nullable=True, index=True)  # NULL for anonymous

    # Reaction type
    reaction_type = Column(
        String(50), nullable=False
    )  # 'love', 'support', 'healing', 'strength', 'gratitude'

    # Anonymity
    is_anonymous = Column(Boolean, default=True)

    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relations
    post = relationship("CommunityPost", back_populates="reactions")


class CommunityComment(Base):
    __tablename__ = "community_comments"

    id = Column(Integer, primary_key=True, index=True)
    post_id = Column(
        Integer, ForeignKey("community_posts.id"), nullable=False, index=True
    )
    user_id = Column(Integer, nullable=True, index=True)

    # Content
    content = Column(Text, nullable=False)

    # Anonymity & Privacy
    is_anonymous = Column(Boolean, default=True)
    pseudonym = Column(String(100), nullable=True)

    # Moderation
    is_approved = Column(Boolean, default=False)

    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    post = relationship("CommunityPost", back_populates="comments")


class CommunityChallenge(Base):
    __tablename__ = "community_challenges"

    id = Column(Integer, primary_key=True, index=True)

    # Challenge info
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    emoji = Column(String(10), nullable=True)

    # Challenge type
    challenge_type = Column(
        String(50), nullable=False
    )  # '30_days_gratitude', 'healing_journey', etc.
    duration_days = Column(Integer, default=30)

    # Timeline
    start_date = Column(DateTime, nullable=False)
    end_date = Column(DateTime, nullable=False)

    # Rules & Info
    daily_prompt = Column(Text, nullable=True)
    rules = Column(JSON, nullable=True)

    # Stats
    participant_count = Column(Integer, default=0)

    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ChallengeStat(Base):
    __tablename__ = "challenge_stats"

    id = Column(Integer, primary_key=True, index=True)
    challenge_id = Column(
        Integer, ForeignKey("community_challenges.id"), nullable=False, index=True
    )
    user_id = Column(Integer, nullable=True, index=True)

    # Progress
    days_completed = Column(Integer, default=0)
    entries = Column(JSON, nullable=True)  # [{day: 1, content: "...", date: "..."}]

    # Status
    is_completed = Column(Boolean, default=False)

    # Timestamps
    joined_date = Column(DateTime, default=datetime.utcnow)
    completed_date = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class SavedPost(Base):
    __tablename__ = "saved_posts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, index=True, nullable=False)
    post_id = Column(
        Integer, ForeignKey("community_posts.id"), index=True, nullable=False
    )
    saved_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relations
    post = relationship("CommunityPost", back_populates="saved_by")
