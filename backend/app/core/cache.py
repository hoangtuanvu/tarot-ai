import cachetools

from core.config import settings

cache = cachetools.TTLCache(maxsize=settings.CACHE_SIZE, ttl=settings.CACHE_EXPIRE_TIME)
