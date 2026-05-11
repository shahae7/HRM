from datetime import date
from fastapi import APIRouter, Depends, Body
from sqlalchemy.orm import Session

from app.database.session import SessionLocal
from app.dependencies.auth import get_current_user, admin_required
from app.schemas.wfh import WfhCreate, WfhStatusUpdate, WfhListResponse, WfhResponse
from app.services import wfh_service

router = APIRouter(
    prefix="/wfh",
    tags=["WFH"]
)

WFH_REQUEST_EXAMPLE = {
    "summary": "WFH request",
    "value": {
        "start_date": "2026-03-25",
        "end_date": "2026-03-26",
        "description": "Working from home due to internet maintenance."
    }
}

WFH_STATUS_EXAMPLE = {
    "summary": "Approve request",
    "value": {
        "status": "APPROVED"
    }
}

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/apply", response_model=WfhResponse, response_model_exclude_none=True)
def apply_wfh(
    data: WfhCreate = Body(..., examples={"request": WFH_REQUEST_EXAMPLE}),
    db: Session = Depends(get_db),
    user = Depends(get_current_user)
):
    return wfh_service.apply_wfh(
        db,
        user,
        data.start_date,
        data.end_date,
        data.description
    )


@router.patch("/{request_id}/status", response_model=WfhResponse, response_model_exclude_none=True)
def update_status(
    request_id: int,
    data: WfhStatusUpdate = Body(..., examples={"status": WFH_STATUS_EXAMPLE}),
    db: Session = Depends(get_db),
    user = Depends(admin_required)
):
    return wfh_service.update_wfh_status(db, request_id, data.status, user.id)


@router.get("/", response_model=WfhListResponse, response_model_exclude_none=True)
def get_wfh_requests(
    employee_id: int | None = None,
    status: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    search: str | None = None,
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
    user = Depends(admin_required)
) -> WfhListResponse:
    return wfh_service.get_wfh_requests(db, employee_id, status, start_date, end_date, search, limit, offset)


@router.get("/me", response_model=WfhListResponse, response_model_exclude_none=True)
def get_my_wfh_requests(
    status: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
    user = Depends(get_current_user)
) -> WfhListResponse:
    return wfh_service.get_my_wfh_requests(db, user, status, start_date, end_date, limit, offset)
