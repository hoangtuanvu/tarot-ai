from sqlalchemy import Column, Integer, String, Text, DateTime, Index, UniqueConstraint
from datetime import datetime

from app.db.base import Base


class IntelligenceCache(Base):
    """DB-level cache for LLM-generated intelligence results.

    One row per (user_id, cache_type, cache_key).
    - cache_type: 'weekly' | 'patterns'
    - cache_key:  ISO date string — week_start for weekly, today for patterns
    - payload:    Full JSON-serialised response
    - computed_at: Timestamp of generation (for potential TTL logic in future)
    """

    __tablename__ = "intelligence_cache"
    __table_args__ = (
        UniqueConstraint("user_id", "cache_type", "cache_key", name="uq_intelligence_cache"),
        Index("ix_intelligence_cache_lookup", "user_id", "cache_type", "cache_key"),
    )

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, nullable=False)
    cache_type = Column(String(32), nullable=False)   # 'weekly' | 'patterns'
    cache_key = Column(String(32), nullable=False)    # ISO date string
    payload = Column(Text, nullable=False)             # JSON string
    computed_at = Column(DateTime, default=datetime.utcnow, nullable=False)
