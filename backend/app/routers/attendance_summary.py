from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.session import SessionLocal
from app.dependencies.auth import admin_required
from app.schemas.attendance_summary import (
    AttendanceSummaryCreate,
    AttendanceSummaryUpdate,
    AttendanceSummaryListResponse,
    AttendanceSummaryResponse
)
from app.schemas.base import MessageResponse
from app.services import attendance_summary_service
from fastapi import HTTPException

router = APIRouter(
    prefix="/attendance-summary",
    tags=["Attendance Summary"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/", response_model=AttendanceSummaryResponse, response_model_exclude_none=True)
def create_summary(
    data: AttendanceSummaryCreate,
    db: Session = Depends(get_db),
    user = Depends(admin_required)
):

    return attendance_summary_service.create_summary(db, data, user.id)


@router.put("/{summary_id}", response_model=AttendanceSummaryResponse, response_model_exclude_none=True)
def update_summary(
    summary_id: int,
    data: AttendanceSummaryUpdate,
    db: Session = Depends(get_db),
    user = Depends(admin_required)
):

    return attendance_summary_service.update_summary(db, summary_id, data, user.id)


@router.get("/", response_model=AttendanceSummaryListResponse, response_model_exclude_none=True)
def get_summaries(
    month: int | None = None,
    year: int | None = None,
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
    user = Depends(admin_required)
) -> AttendanceSummaryListResponse:

    if (month is None) != (year is None):
        raise HTTPException(status_code=400, detail="Month and year are required together")

    return attendance_summary_service.get_summaries(db, month, year, limit, offset)


@router.delete("/{summary_id}", response_model=MessageResponse, response_model_exclude_none=True)
def delete_summary(
    summary_id: int,
    db: Session = Depends(get_db),
    user = Depends(admin_required)
):

    return attendance_summary_service.delete_summary(db, summary_id, user.id)
