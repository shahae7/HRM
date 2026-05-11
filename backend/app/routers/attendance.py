from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import SessionLocal
from app.dependencies.auth import get_current_user, admin_required
from app.models.user import Role
from app.models.employee import Employee
from app.services import attendance_service
from app.schemas.attendance import (
    AttendanceListResponse,
    AttendanceCheckInRequest,
    AttendanceCheckOutRequest,
    AttendanceMinHoursUpdate,
    AttendanceMinHoursResponse,
    AttendanceLogListResponse,
    AttendanceDailyResponse,
    AttendanceResponse
)
from datetime import date

router = APIRouter(
    prefix="/attendance",
    tags=["Attendance"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/check-in", response_model=AttendanceResponse, response_model_exclude_none=True)
def check_in(
    data: AttendanceCheckInRequest | None = None,
    db: Session = Depends(get_db),
    user = Depends(get_current_user)
):

    location = data.location if data else None

    return attendance_service.check_in(db, user, location)


@router.post("/check-out", response_model=AttendanceResponse, response_model_exclude_none=True)
def check_out(
    data: AttendanceCheckOutRequest | None = None,
    db: Session = Depends(get_db),
    user = Depends(get_current_user)
):

    location = data.location if data else None

    return attendance_service.check_out(db, user, location)


@router.get("/history", response_model=AttendanceListResponse, response_model_exclude_none=True)
def get_attendance_history(
    month: int | None = None,
    year: int | None = None,
    day: int | None = None,
    date_str: str | None = None,
    start_date_str: str | None = None,
    end_date_str: str | None = None,
    employee_id: int | None = None,
    sort_by: str | None = None,
    sort_order: str | None = None,
    limit: int = 10,
    offset: int = 0,
    db: Session = Depends(get_db),
    user = Depends(get_current_user)
) -> AttendanceListResponse:

    if (month is None) != (year is None):
        raise HTTPException(status_code=400, detail="Month and year are required together")

    if date_str and (day or month or year or start_date_str or end_date_str):
        raise HTTPException(status_code=400, detail="Use either date_str or day/month/year")

    if day is not None and (month is None or year is None):
        raise HTTPException(status_code=400, detail="Day, month, and year are required together")

    if (start_date_str is None) != (end_date_str is None):
        raise HTTPException(status_code=400, detail="Start and end dates are required together")

    if (start_date_str or end_date_str) and (day or month or year):
        raise HTTPException(status_code=400, detail="Use either start/end dates or day/month/year")

    if employee_id:
        if user.role != Role.ADMIN:
            employee = db.query(Employee).filter(
                Employee.user_id == user.id,
                Employee.deleted == 0
            ).first()

            if not employee:
                raise HTTPException(status_code=404, detail="Employee not found")

            if employee_id != employee.id:
                raise HTTPException(status_code=403, detail="Admin access required")
    else:
        employee = db.query(Employee).filter(
            Employee.user_id == user.id,
            Employee.deleted == 0
        ).first()

        if not employee:
            raise HTTPException(status_code=404, detail="Employee not found")

        employee_id = employee.id

    start_date = None
    end_date = None

    if start_date_str and end_date_str:
        try:
            start_date = date.fromisoformat(start_date_str)
            end_date = date.fromisoformat(end_date_str)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format")
        if start_date > end_date:
            raise HTTPException(status_code=400, detail="Invalid date range")
    elif date_str:
        try:
            target_date = date.fromisoformat(date_str)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format")
        start_date = target_date
        end_date = target_date
    elif day is not None and month and year:
        target_date = date(year, month, day)
        start_date = target_date
        end_date = target_date
    elif month and year:
        start_date = date(year, month, 1)
        if month == 12:
            end_date = date(year + 1, 1, 1)
        else:
            end_date = date(year, month + 1, 1)

    return attendance_service.get_attendance(
        db,
        employee_id,
        start_date,
        end_date,
        sort_by or "date",
        sort_order or "desc",
        limit,
        offset
    )


@router.get("/min-hours", response_model=AttendanceMinHoursResponse, response_model_exclude_none=True)
def get_min_hours(
    db: Session = Depends(get_db),
    user = Depends(get_current_user)
) -> AttendanceMinHoursResponse:

    return {
        "min_required_hours": attendance_service.get_min_required_hours(db)
    }


@router.put("/min-hours", response_model=AttendanceMinHoursResponse, response_model_exclude_none=True)
def update_min_hours(
    data: AttendanceMinHoursUpdate,
    db: Session = Depends(get_db),
    user = Depends(admin_required)
) -> AttendanceMinHoursResponse:

    settings = attendance_service.update_min_required_hours(
        db,
        data.min_required_hours,
        user.id
    )

    return {"min_required_hours": settings.min_required_hours}


@router.get("/logs", response_model=AttendanceLogListResponse, response_model_exclude_none=True)
def get_attendance_logs(
    month: int | None = None,
    year: int | None = None,
    day: int | None = None,
    date_str: str | None = None,
    start_date_str: str | None = None,
    end_date_str: str | None = None,
    employee_id: int | None = None,
    sort_order: str | None = None,
    limit: int = 10,
    offset: int = 0,
    db: Session = Depends(get_db),
    user = Depends(get_current_user)
) -> AttendanceLogListResponse:

    if (month is None) != (year is None):
        raise HTTPException(status_code=400, detail="Month and year are required together")

    if date_str and (day or month or year or start_date_str or end_date_str):
        raise HTTPException(status_code=400, detail="Use either date_str or day/month/year")

    if day is not None and (month is None or year is None):
        raise HTTPException(status_code=400, detail="Day, month, and year are required together")

    if (start_date_str is None) != (end_date_str is None):
        raise HTTPException(status_code=400, detail="Start and end dates are required together")

    if (start_date_str or end_date_str) and (day or month or year):
        raise HTTPException(status_code=400, detail="Use either start/end dates or day/month/year")

    if employee_id:
        if user.role != Role.ADMIN:
            employee = db.query(Employee).filter(
                Employee.user_id == user.id,
                Employee.deleted == 0
            ).first()

            if not employee:
                raise HTTPException(status_code=404, detail="Employee not found")

            if employee_id != employee.id:
                raise HTTPException(status_code=403, detail="Admin access required")
    else:
        employee = db.query(Employee).filter(
            Employee.user_id == user.id,
            Employee.deleted == 0
        ).first()

        if not employee:
            raise HTTPException(status_code=404, detail="Employee not found")

        employee_id = employee.id

    start_date = None
    end_date = None

    if start_date_str and end_date_str:
        try:
            start_date = date.fromisoformat(start_date_str)
            end_date = date.fromisoformat(end_date_str)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format")
        if start_date > end_date:
            raise HTTPException(status_code=400, detail="Invalid date range")
    elif date_str:
        try:
            target_date = date.fromisoformat(date_str)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format")
        start_date = target_date
        end_date = target_date
    elif day is not None and month and year:
        target_date = date(year, month, day)
        start_date = target_date
        end_date = target_date
    elif month and year:
        start_date = date(year, month, 1)
        if month == 12:
            end_date = date(year + 1, 1, 1)
        else:
            end_date = date(year, month + 1, 1)

    return attendance_service.get_attendance_logs(
        db,
        employee_id,
        start_date,
        end_date,
        sort_order or "desc",
        limit,
        offset
    )




@router.get("/daily", response_model=AttendanceDailyResponse, response_model_exclude_none=True)
def get_daily_attendance(
    day: int | None = None,
    month: int | None = None,
    year: int | None = None,
    date_str: str | None = None,
    employee_id: int | None = None,
    db: Session = Depends(get_db),
    user = Depends(get_current_user)
) -> AttendanceDailyResponse:

    if date_str:
        try:
            target_date = date.fromisoformat(date_str)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format")
    else:
        if day is None or month is None or year is None:
            raise HTTPException(status_code=400, detail="Day, month, and year are required")
        target_date = date(year, month, day)

    if user.role == Role.ADMIN:
        if employee_id is not None:
            return attendance_service.get_daily_attendance(db, target_date, employee_id)
        return attendance_service.get_daily_attendance(db, target_date, None)

    employee = db.query(Employee).filter(
        Employee.user_id == user.id,
        Employee.deleted == 0
    ).first()

    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    if employee_id is not None and employee_id != employee.id:
        raise HTTPException(status_code=403, detail="Admin access required")

    return attendance_service.get_daily_attendance(db, target_date, employee.id)
