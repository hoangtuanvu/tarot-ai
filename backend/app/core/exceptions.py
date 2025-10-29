from fastapi import Request, HTTPException, status
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from loguru import logger
from slowapi.errors import RateLimitExceeded


async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Handle validation errors globally and log them."""
    error_details = exc.errors()
    error_messages = []

    for error in error_details:
        location = " | ".join(str(loc) for loc in error.get("loc", []))
        message = f"{error.get('msg', 'Validation error')}"
        error_messages.append(f"{location}: {message}")

    error_message = "; ".join(error_messages)
    logger.error(f"Validation error: {error_message}")

    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "code": status.HTTP_422_UNPROCESSABLE_ENTITY,
            "message": error_message,
        },
    )


async def custom_rate_limit_handler(request: Request, exc: RateLimitExceeded):
    logger.error(f"Rate limit error: {str(exc)}")

    return JSONResponse(
        status_code=exc.status_code,
        content={
            "code": exc.status_code,
            "message": str(exc),
        },
    )


async def http_exception_handler(request: Request, exc: HTTPException):
    logger.warning(f"HTTPException: {exc.detail}")
    return JSONResponse(
        status_code=exc.status_code,
        content={"code": exc.status_code, "message": exc.detail},
    )
