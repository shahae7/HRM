from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import SessionLocal
from app.dependencies.auth import get_current_user
from app.models.user import Role
from app.models.employee import Employee
from app.services import calendar_service
from app.schemas.calendar import CalendarResponse

router = APIRouter(
    prefix="/calendar",
    tags=["Calendar"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/", response_model=CalendarResponse, response_model_exclude_none=True)
def get_calendar(
    month: int,
    year: int,
    employee_id: int | None = None,
    db: Session = Depends(get_db),
    user = Depends(get_current_user)
) -> CalendarResponse:

    employee = db.query(Employee).filter(
        Employee.user_id == user.id,
        Employee.deleted == 0
    ).first()

    if employee_id is not None:
        if user.role == Role.ADMIN:
            pass
        else:
            if not employee:
                raise HTTPException(status_code=400, detail="Employee record not found")
            if employee.id != employee_id:
                raise HTTPException(status_code=403, detail="Not allowed")
    else:
        if user.role == Role.ADMIN and not employee:
            raise HTTPException(status_code=400, detail="employee_id is required for admin")
        if not employee:
            raise HTTPException(status_code=400, detail="Employee record not found")
        employee_id = employee.id

    return {"data": calendar_service.get_calendar(db, employee_id, month, year)}
