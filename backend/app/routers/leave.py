from datetime import date
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.session import SessionLocal
from app.dependencies.auth import get_current_user, admin_required
from app.schemas.leave import LeaveCreate, LeaveStatusUpdate, LeaveListResponse, LeaveResponse
from app.services import leave_service

router = APIRouter(
    prefix="/leaves",
    tags=["Leaves"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/apply", response_model=LeaveResponse, response_model_exclude_none=True)
def apply_leave(
    data: LeaveCreate,
    db: Session = Depends(get_db),
    user = Depends(get_current_user)
):

    return leave_service.apply_leave(
        db,
        user,
        data.start_date,
        data.end_date,
        data.leave_type
    )


@router.patch("/{leave_id}/status", response_model=LeaveResponse, response_model_exclude_none=True)
def update_status(
    leave_id: int,
    data: LeaveStatusUpdate,
    db: Session = Depends(get_db),
    user = Depends(admin_required)
):

    return leave_service.update_leave_status(db, leave_id, data.status, user.id)


@router.get("/", response_model=LeaveListResponse, response_model_exclude_none=True)
def get_leaves(
    employee_id: int | None = None,
    status: str | None = None,
    leave_type: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    search: str | None = None,
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
    user = Depends(admin_required)
) -> LeaveListResponse:

    return leave_service.get_leaves(
        db,
        employee_id,
        status,
        leave_type,
        start_date,
        end_date,
        search,
        limit,
        offset
    )


@router.get("/me", response_model=LeaveListResponse, response_model_exclude_none=True)
def get_my_leaves(
    status: str | None = None,
    leave_type: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
    user = Depends(get_current_user)
) -> LeaveListResponse:

    return leave_service.get_my_leaves(
        db,
        user,
        status,
        leave_type,
        start_date,
        end_date,
        limit,
        offset
    )
