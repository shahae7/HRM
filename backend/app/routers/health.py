from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.database.session import SessionLocal
from app.utils.redis_client import get_redis

router = APIRouter(
    prefix="/health",
    tags=["Health"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("")
def health_check(db: Session = Depends(get_db)):
    db_ok = True
    redis_ok = True
    details = {}

    try:
        db.execute(text("SELECT 1"))
        details["db"] = "ok"
    except Exception:
        db_ok = False
        details["db"] = "error"

    try:
        redis_client = get_redis()
        if not redis_client:
            redis_ok = False
            details["redis"] = "not_configured"
        else:
            redis_client.ping()
            details["redis"] = "ok"
    except Exception:
        redis_ok = False
        details["redis"] = "error"

    return {
        "status": "ok" if (db_ok and redis_ok) else "degraded",
        "details": details
    }
