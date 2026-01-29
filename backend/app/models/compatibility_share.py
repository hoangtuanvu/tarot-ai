import secrets
from datetime import datetime, timedelta
from sqlalchemy import Column, Integer, String, DateTime
from app.db.base import Base


class CompatibilityShare(Base):
    __tablename__ = "compatibility_shares"

    id = Column(Integer, primary_key=True, autoincrement=True)
    reading_id = Column(Integer, nullable=False, index=True)
    share_token = Column(String(64), unique=True, nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    expires_at = Column(DateTime, nullable=False, index=True)
    view_count = Column(Integer, default=0)

    @staticmethod
    def generate_token() -> str:
        """Generate a secure, URL-safe token for sharing"""
        return secrets.token_urlsafe(32)

    @staticmethod
    def get_expiry_date(days: int = 365) -> datetime:
        """Get expiry date from now"""
        return datetime.utcnow() + timedelta(days=days)

    def is_expired(self) -> bool:
        """Check if share link has expired"""
        return datetime.utcnow() > self.expires_at
