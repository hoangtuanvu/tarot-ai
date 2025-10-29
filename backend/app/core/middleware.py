from loguru import logger
from fastapi import Request
import time


async def add_process_time_header(request: Request, call_next):
    # If this is any "/.../stream" endpoint, skip timing and dependency capture
    if request.url.path.endswith("/stream"):
        return await call_next(request)

    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    response.headers["X-Process-Time"] = f"{process_time:.5f}"
    return response


async def log_structured_requests(request: Request, call_next):
    logger.info(
        {
            "event": "request",
            "method": request.method,
            "url": str(request.url),
            "headers": dict(request.headers),
            "client": request.client.host,
        }
    )
    response = await call_next(request)
    logger.info({"event": "response", "status_code": response.status_code})
    return response
