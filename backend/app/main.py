from fastapi import FastAPI, APIRouter
from fastapi.middleware.cors import CORSMiddleware
import asyncio
import logging

from app.routers import auth
from app.routers import department
from app.routers import stack
from app.routers import employee
from app.routers import attendance
from app.routers import leave
from app.routers import holiday
from app.routers import calendar
from app.routers import attendance_summary
from app.routers import user
from app.routers import health
from app.routers import wfh
from app.routers import dashboard
from app.database.session import SessionLocal
from app.services import attendance_service

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s"
)

app = FastAPI()
logger = logging.getLogger(__name__)

API_PREFIX = "/api/v1"

def _warm_openapi():
    try:
        app.openapi()
        logger.info("OpenAPI schema cached")
    except Exception:
        logger.exception("Failed to generate OpenAPI schema")


def _run_missing_checkout_check():
    db = SessionLocal()
    try:
        attendance_service.notify_missing_checkout(db)
    except Exception:
        logger.exception("Failed to notify missing checkouts")
    finally:
        db.close()


def _get_interval_seconds() -> int:
    db = SessionLocal()
    try:
        min_hours = attendance_service.get_min_required_hours(db)
    except Exception:
        logger.exception("Failed to get min required hours, using 1 hour fallback")
        min_hours = 1
    finally:
        db.close()

    if not min_hours or min_hours <= 0:
        min_hours = 1

    return int(min_hours * 3600)


async def _missing_checkout_scheduler():
    while True:
        await asyncio.to_thread(_run_missing_checkout_check)
        interval_seconds = _get_interval_seconds()
        await asyncio.sleep(interval_seconds)


@app.on_event("startup")
async def start_missing_checkout_scheduler():
    app.state.missing_checkout_task = asyncio.create_task(_missing_checkout_scheduler())
    asyncio.create_task(asyncio.to_thread(_warm_openapi))


@app.on_event("shutdown")
async def stop_missing_checkout_scheduler():
    task = getattr(app.state, "missing_checkout_task", None)
    if task:
        task.cancel()

# CORS configuration
origins = [
    "http://localhost:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,  # allowed frontend URLs
    allow_credentials=True,
    allow_methods=["*"],  # allow all HTTP methods
    allow_headers=["*"],  # allow all headers
)

api_router = APIRouter(prefix=API_PREFIX)
api_router.include_router(auth.router)
api_router.include_router(department.router)
api_router.include_router(stack.router)
api_router.include_router(employee.router)
api_router.include_router(attendance.router)
api_router.include_router(leave.router)
api_router.include_router(holiday.router)
api_router.include_router(calendar.router)
api_router.include_router(attendance_summary.router)
api_router.include_router(user.router)
api_router.include_router(health.router)
api_router.include_router(wfh.router)
api_router.include_router(dashboard.router)

app.include_router(api_router)
