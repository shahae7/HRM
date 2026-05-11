from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.session import SessionLocal
from app.schemas.department import (
    DepartmentCreate,
    DepartmentUpdate,
    DepartmentListResponse,
    DepartmentDetailResponse,
    DepartmentBasicResponse
)
from app.dependencies.auth import get_current_user, admin_required
from app.services import department_service

router = APIRouter(
    prefix="/departments",
    tags=["Departments"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/", response_model=DepartmentBasicResponse, response_model_exclude_none=True)
def create_department(
    data: DepartmentCreate,
    db: Session = Depends(get_db),
    user = Depends(admin_required)
):
    return department_service.create_department(
        db,
        data.name,
        user.id
    )


@router.get("/", response_model=DepartmentListResponse, response_model_exclude_none=True)
def get_departments(
    search: str | None = None,
    limit: int = 10,
    offset: int = 0,
    db: Session = Depends(get_db),
    user = Depends(get_current_user)
) -> DepartmentListResponse:
    return department_service.get_departments(
        db,
        search,
        limit,
        offset
    )


@router.get("/{dept_id}", response_model=DepartmentDetailResponse, response_model_exclude_none=True)
def get_department(
    dept_id: int,
    db: Session = Depends(get_db),
    user = Depends(admin_required)
) -> DepartmentDetailResponse:
    return department_service.get_department_by_id(
        db,
        dept_id
    )


@router.put("/{dept_id}", response_model=DepartmentBasicResponse, response_model_exclude_none=True)
def update_department(
    dept_id: int,
    data: DepartmentUpdate,
    db: Session = Depends(get_db),
    user = Depends(admin_required)
):
    return department_service.update_department(
        db,
        dept_id,
        data.name,
        user.id
    )


@router.delete("/{dept_id}")
def delete_department(
    dept_id: int,
    db: Session = Depends(get_db),
    user = Depends(admin_required)
):
    return department_service.delete_department(
        db,
        dept_id,
        user.id
    )
