from datetime import datetime

from sqlalchemy import Column, String, DateTime, Integer, Boolean
from app.db.base import Base


# Auth provider literals stored on User.auth_provider.
AUTH_PROVIDER_LOCAL = "local"
AUTH_PROVIDER_GOOGLE = "google"
AUTH_PROVIDER_APPLE = "apple"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String, nullable=True)
    email = Column(String, unique=True, nullable=False)
    # Nullable because OAuth-only accounts have no password.
    password_hash = Column(String, nullable=True)
    is_admin = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Email/password verification (OTP-based).
    auth_provider = Column(String, nullable=False, default=AUTH_PROVIDER_LOCAL)
    email_verified = Column(Boolean, nullable=False, default=False)
    email_verification_code = Column(String, nullable=True)
    email_verification_expires = Column(DateTime, nullable=True)
