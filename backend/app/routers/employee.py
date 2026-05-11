from fastapi import APIRouter, Depends, Body
from sqlalchemy.orm import Session

from app.database.session import SessionLocal
from app.schemas.employee import (
    EmployeeCreate,
    EmployeeListResponse,
    EmployeeProfileResponse,
    EmployeeProfilePatchRequest
)
from app.dependencies.auth import get_current_user, admin_required
from app.services import employee_service

router = APIRouter(
    prefix="/employees",
    tags=["Employees"]
)

EMPLOYEE_PROFILE_PARTIAL_EXAMPLE = {
    "summary": "Partial update",
    "value": {
        "first_name": "John",
        "phone": "+91-9876543210",
        "address": {
            "city": "Chennai",
            "state": "Tamil Nadu"
        },
        "employment_details": {
            "designation": "Software Engineer",
            "stack": ["Frontend", "Backend"]
        },
        "skills": ["FastAPI", "PostgreSQL"]
    }
}


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/", response_model=EmployeeProfileResponse, response_model_exclude_none=True)
async def create_employee(
    data: EmployeeCreate,
    db: Session = Depends(get_db),
    user = Depends(admin_required)
):

    return await employee_service.create_employee(
        db,
        data,
        user.id
    )


@router.get("/", response_model=EmployeeListResponse, response_model_exclude_none=True)
def get_employees(
    search: str | None = None,
    limit: int = 10,
    offset: int = 0,
    db: Session = Depends(get_db),
    user = Depends(admin_required)
) -> EmployeeListResponse:

    return employee_service.get_employees(
        db,
        search,
        limit,
        offset
    )


@router.get("/{emp_id}", response_model=EmployeeProfileResponse, response_model_exclude_none=True)
def get_employee(
    emp_id: int,
    db: Session = Depends(get_db),
    user = Depends(get_current_user)
):

    return employee_service.get_employee_by_id(
        db,
        emp_id
    )


@router.patch(
    "/{emp_id}",
    response_model=EmployeeProfileResponse,
    response_model_exclude_none=True,
    summary="Partial update employee profile",
    description="Updates only the provided fields. Missing fields are not cleared."
)
def patch_employee(
    emp_id: int,
    data: EmployeeProfilePatchRequest = Body(
        ...,
        examples={"partial": EMPLOYEE_PROFILE_PARTIAL_EXAMPLE}
    ),
    db: Session = Depends(get_db),
    user = Depends(get_current_user)
):
    return employee_service.patch_employee_profile(
        db,
        emp_id,
        data,
        user.id
    )


@router.delete("/{emp_id}")
def delete_employee(
    emp_id: int,
    db: Session = Depends(get_db),
    user = Depends(admin_required)
):

    return employee_service.delete_employee(
        db,
        emp_id,
        user.id
    )
