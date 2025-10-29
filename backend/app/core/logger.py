import sys
from loguru import logger

from app.core.config import settings


def configure_logging():
    logger.add(
        sys.stderr,
        level=settings.LOGURU_LEVEL,
        format=settings.LOGURU_FORMAT,
        colorize=True,
        backtrace=True,
        diagnose=True,
    )

    logger.add(
        settings.LOGURU_FILE,
        level=settings.LOGURU_LEVEL,
        rotation=settings.LOGURU_ROTATION,
        format=settings.LOGURU_FORMAT,
        colorize=False,
        backtrace=True,
        diagnose=True,
    )
