from redis import Redis
from app.core.config import settings

_redis_client = None  # ✅ keep it simple (avoid type issues)


def get_redis():
    global _redis_client

    if _redis_client is not None:
        try:
            _redis_client.ping()  # 🔥 re-check connection
            return _redis_client
        except:
            _redis_client = None  # reset if dead

    try:
        client = Redis.from_url(settings.REDIS_URL, decode_responses=True)
        client.ping()
        print("✅ Redis connected")
        _redis_client = client
    except Exception as e:
        print("❌ Redis not available:", e)
        _redis_client = None

    return _redis_client