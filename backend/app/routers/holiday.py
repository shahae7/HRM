from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.session import SessionLocal
from app.dependencies.auth import get_current_user, admin_required
from app.schemas.holiday import HolidayCreate, HolidayListResponse, HolidayResponse
from fastapi import HTTPException
from datetime import date
from app.services import holiday_service

router = APIRouter(
    prefix="/holidays",
    tags=["Holidays"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/", response_model=HolidayResponse, response_model_exclude_none=True)
def create_holiday(
    data: HolidayCreate,
    db: Session = Depends(get_db),
    user = Depends(admin_required)
):

    return holiday_service.create_holiday(db, data.date, data.title, user.id)


@router.get("/", response_model=HolidayListResponse, response_model_exclude_none=True)
def get_holidays(
    month: int | None = None,
    year: int | None = None,
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
    user = Depends(get_current_user)
) -> HolidayListResponse:

    if (month is None) != (year is None):
        raise HTTPException(status_code=400, detail="Month and year are required together")

    start_date = None
    end_date = None

    if month and year:
        start_date = date(year, month, 1)
        if month == 12:
            end_date = date(year + 1, 1, 1)
        else:
            end_date = date(year, month + 1, 1)

    return holiday_service.get_holidays(db, start_date, end_date, limit, offset)
