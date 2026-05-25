from contextlib import asynccontextmanager
from pathlib import Path
from loguru import logger
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from slowapi import Limiter
from slowapi.util import get_remote_address
from slowapi.middleware import SlowAPIMiddleware
from starlette.middleware.base import BaseHTTPMiddleware

from app.api.v1 import auth, readings, users, deck, card
from app.api.v1.agent import router as agent_router
from app.api.v1.auth import router as auth_router
from app.api.v1.card import router as card_router
from app.api.v1.journal import router as journal_router
from app.api.v1.gratitude import router as gratitude_router
from app.api.v1.readings import router as readings_router
from app.api.v1.numerology import router as numerology_router
from app.api.v1.feedback import router as feedback_router
from app.api.v1.notifications import router as notifications_router
from app.api.v1.articles import router as articles_router
from app.api.v1.insights import router as insights_router
from app.api.v1.streaks import router as streaks_router
from app.api.v1.user_settings import router as user_settings_router
from app.api.v1.intelligence import router as intelligence_router
from app.api.v1.users import router as users_router
from app.api.v1.app_version import router as app_version_router
from app.api.v1.journey import router as journey_router
# from app.api.v1.community import router as community_router  # Disabled - replaced by Numerology
from app.core.config import settings
from app.core.logger import configure_logging
from app.core.cache import cache
from app.core.middleware import add_process_time_header
from app.core.exceptions import (
    validation_exception_handler,
    http_exception_handler,
)
from app.core.scheduler import create_scheduler
from app.db.models import connect_to_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    configure_logging()
    logger.info("Logging configured successfully.")

    await connect_to_database()
    logger.info("Connected to database successfully.")

    cache.clear()
    logger.info("Clear cache when shutdown successfully.")

    scheduler = create_scheduler()
    scheduler.start()
    logger.info("APScheduler started")

    yield

    scheduler.shutdown(wait=False)
    logger.info("APScheduler stopped")
    cache.clear()
    logger.info("Clear cache when shutdown successfully.")


app = FastAPI(
    title=settings.PROJECT_NAME,
    description=settings.PROJECT_DESCRIPTION,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    lifespan=lifespan,
)


def _resolve_images_directory() -> Path | None:
    """Locate tarot card image assets across local and container layouts."""
    repo_root = Path(__file__).resolve().parents[2]
    candidates = [
        Path("/app/frontend_images"),
        repo_root / "frontend" / "images",
        repo_root.parent / "frontend" / "images",
    ]

    for candidate in candidates:
        cards_dir = candidate / "cards" / "rws"
        if candidate.exists() and candidate.is_dir() and cards_dir.exists() and any(cards_dir.glob("*.jpg")):
            return candidate

    return None


_images_dir = _resolve_images_directory()
if _images_dir:
    app.mount("/images", StaticFiles(directory=str(_images_dir)), name="images")
    logger.info(f"Serving tarot images from: {_images_dir}")
else:
    logger.warning("Tarot image directory not found; /images routes will return 404")


_uploads_dir = Path(__file__).resolve().parents[1] / "uploads"
_uploads_dir.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(_uploads_dir)), name="uploads")


class _UploadsAvatarCacheMiddleware(BaseHTTPMiddleware):
    """Inject long-lived Cache-Control headers for immutable avatar files.

    Avatar filenames are UUID-based, so a new file is created on every upload.
    The old URL is never reused, making a 1-year immutable cache safe.
    """

    async def dispatch(self, request, call_next):
        response = await call_next(request)
        if request.url.path.startswith("/uploads/avatars/"):
            response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
        return response


app.add_middleware(_UploadsAvatarCacheMiddleware)


# Create a Limiter instance
limiter = Limiter(
    key_func=get_remote_address,
    default_limits=settings.RATE_LIMITS.split(","),
    enabled=settings.RATE_LIMITS_ENABLED,
)

# Add the Limiter instance to app state
app.state.limiter = limiter

# Add middlewares to the application
app.add_middleware(SlowAPIMiddleware)
app.add_middleware(BaseHTTPMiddleware, add_process_time_header)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "https://healinglinh.life",
        "https://www.healinglinh.life",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register the exception handlers
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(HTTPException, http_exception_handler)

# Routers
app.include_router(
    readings.router, prefix=f"{settings.API_V1_STR}/readings", tags=["Readings"]
)
app.include_router(deck.router, prefix=f"{settings.API_V1_STR}/decks", tags=["Decks"])
app.include_router(card.router, prefix=f"{settings.API_V1_STR}/cards", tags=["Cards"])
app.include_router(agent_router, prefix=f"{settings.API_V1_STR}/agent", tags=["agent"])
app.include_router(auth_router, prefix=f"{settings.API_V1_STR}/auth", tags=["auth"])
app.include_router(card_router, prefix=f"{settings.API_V1_STR}/card", tags=["card"])
app.include_router(
    gratitude_router, prefix=f"{settings.API_V1_STR}/gratitude", tags=["gratitude"]
)
app.include_router(
    journal_router, prefix=f"{settings.API_V1_STR}/journal", tags=["journal"]
)
# NOTE: `readings.router` (imported above) and `readings_router` are the SAME
# router object — registering both made every readings endpoint resolve through
# duplicate route definitions, doubling middleware work per request. Removed.
app.include_router(
    numerology_router, prefix=f"{settings.API_V1_STR}/numerology", tags=["numerology"]
)
app.include_router(
    feedback_router, prefix=f"{settings.API_V1_STR}/feedback", tags=["feedback"]
)
app.include_router(
    notifications_router, prefix=f"{settings.API_V1_STR}/notifications", tags=["notifications"]
)
app.include_router(articles_router, prefix=f"{settings.API_V1_STR}", tags=["articles"])
app.include_router(insights_router, prefix=f"{settings.API_V1_STR}/insights", tags=["insights"])
app.include_router(streaks_router, prefix=f"{settings.API_V1_STR}/streaks", tags=["streaks"])
app.include_router(user_settings_router, prefix=f"{settings.API_V1_STR}/settings", tags=["settings"])
app.include_router(intelligence_router, prefix=f"{settings.API_V1_STR}/intelligence", tags=["intelligence"])
app.include_router(users_router, prefix=f"{settings.API_V1_STR}/users", tags=["users"])
app.include_router(
    app_version_router,
    prefix=f"{settings.API_V1_STR}/app-version",
    tags=["app-version"],
)
app.include_router(journey_router, prefix=f"{settings.API_V1_STR}/journey", tags=["journey"])
# Community router disabled - replaced by Numerology feature
# app.include_router(
#     community_router, prefix=f"{settings.API_V1_STR}/community", tags=["community"]
# )


if __name__ == "__main__":
    # Start the application using an ASGI server (e.g., uvicorn)
    import uvicorn

    uvicorn.run(
        "main:app",
        host=settings.DOMAIN,
        port=int(settings.PORT),
        reload=False,
        workers=int(settings.N_WORKERS),
        log_level=settings.LOGURU_LEVEL.lower(),
    )
