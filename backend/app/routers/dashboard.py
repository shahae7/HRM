from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import SessionLocal
from app.dependencies.auth import admin_required
from app.schemas.dashboard import DashboardSummaryResponse
from app.services import dashboard_service

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("", response_model=DashboardSummaryResponse, response_model_exclude_none=True)
def get_dashboard_summary(
    date_str: str | None = None,
    db: Session = Depends(get_db),
    user = Depends(admin_required)
) -> DashboardSummaryResponse:

    target_date = None
    if date_str:
        try:
            target_date = date.fromisoformat(date_str)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format")

    return dashboard_service.get_dashboard_summary(db, target_date)
