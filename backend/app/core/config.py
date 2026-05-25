from typing import Annotated, Any, Literal

from pydantic import AnyUrl, BeforeValidator, computed_field
from pydantic_settings import BaseSettings, SettingsConfigDict

from app.utils.utils import parse_cors


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", env_ignore_empty=True, extra="ignore"
    )
    API_V1_STR: str = "/api/v1/tarot-ai"
    RELEASED_VERSION: str
    N_WORKERS: int
    PORT: int
    DOMAIN: str = "localhost"
    ENVIRONMENT: Literal["local", "staging", "production"] = "local"

    @computed_field  # type: ignore[misc]
    @property
    def server_host(self) -> str:
        # Use HTTPS for anything other than local development
        if self.ENVIRONMENT == "local":
            return f"http://{self.DOMAIN}"
        return f"https://{self.DOMAIN}"

    CORS_ORIGINS: Annotated[list[AnyUrl] | str, BeforeValidator(parse_cors)] = []

    PROJECT_NAME: str
    PROJECT_DESCRIPTION: str

    DATABASE_URL: str
    JWT_SECRET: str
    JWT_ALGORITHM: str = "HS256"
    OPENAI_API_KEY: str
    OPENAI_MODEL: str = "gpt-4o-mini"
    ANTHROPIC_API_KEY: str = ""
    # Optional: set to enable Unsplash image search for fresh article cover suggestions
    UNSPLASH_ACCESS_KEY: str = ""

    LOGURU_LEVEL: str
    LOGURU_FILE: str
    LOGURU_ROTATION: str
    LOGURU_FORMAT: str

    CACHE_EXPIRE_TIME: int
    CACHE_SIZE: int

    # Rate Limiting
    RATE_LIMITS: str = "60/minute,1000/hour"
    RATE_LIMITS_ENABLED: bool = True

    # Authentication
    GOOGLE_CLIENT_ID: str
    # iOS native SDK produces tokens with aud = GOOGLE_IOS_CLIENT_ID, which is
    # different from the web OAuth client ID. Set this to the value from
    # Google Cloud Console → Credentials → iOS client.
    GOOGLE_IOS_CLIENT_ID: str = ""
    SECRET_KEY: str

    # App version gate — used by GET /api/v1/app-version (public).
    # RELEASED_VERSION = latest published version (soft-update prompt).
    # APP_MINIMUM_VERSION = oldest acceptable version (force-update gate).
    # APP_STORE_URL_IOS / APP_STORE_URL_ANDROID = deep links into stores.
    # / Cổng kiểm soát phiên bản app — dùng bởi GET /api/v1/app-version (public).
    # RELEASED_VERSION = phiên bản mới nhất (gợi ý cập nhật mềm).
    # APP_MINIMUM_VERSION = phiên bản cũ nhất được chấp nhận (bắt buộc cập nhật).
    APP_MINIMUM_VERSION: str = "1.0.0"
    APP_STORE_URL_IOS: str = "https://apps.apple.com/app/healinglinh/id6766048466"
    APP_STORE_URL_ANDROID: str = ""
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 30

    # Frontend URL
    FRONTEND_URL: str = "http://localhost:3000"

    # Apple Sign-In
    APPLE_BUNDLE_ID: str = "com.healinglinh.tarot"

    # Upload directory
    UPLOAD_DIR: str = "uploads/community"

    # Scripts
    ARTICLES_SOURCE_FILE: str = ""

    # SMTP / Email
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = "HealinhLinh <no-reply@healinglinh.life>"
    SMTP_USE_TLS: bool = True   # STARTTLS on port 587 (default)
    SMTP_USE_SSL: bool = False  # Implicit SSL on port 465 — set True + port 465 as alternative
    # Resend (https://resend.com) — HTTPS-based transport, preferred over raw SMTP.
    # When set, Resend is used as the primary transport and SMTP is skipped.
    # Free tier: 3 000 emails/month.  Get a key at https://resend.com/api-keys
    RESEND_API_KEY: str = ""

    # ── Native Push Notifications (no Expo required) ──────────────────────
    # iOS APNs — token-based auth (p8 key, no expiry)
    # Get these from developer.apple.com → Keys → "Apple Push Notifications service"
    APNS_KEY_P8: str = ""  # Full content of the .p8 file (multi-line OK)
    APNS_KEY_ID: str = ""  # 10-char Key ID (e.g. ABCDE12345)
    APNS_TEAM_ID: str = ""  # 10-char Apple Developer Team ID
    APNS_BUNDLE_ID: str = "com.healinglinh.tarot"
    APNS_USE_SANDBOX: bool = False  # True = sandbox/dev, False = production

    # Android FCM — Firebase service-account JSON (as a single-line JSON string)
    # Get from: Firebase Console → Project Settings → Service accounts → Generate new private key
    FIREBASE_CREDENTIALS_JSON: str = ""  # Set to the raw JSON content of the .json file


settings = Settings()
