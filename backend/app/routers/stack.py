from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.session import SessionLocal
from app.schemas.stack import (
    StackCreate,
    StackUpdate,
    StackListResponse,
    StackDetailResponse,
    StackBasicResponse
)
from app.dependencies.auth import get_current_user, admin_required
from app.services import stack_service

router = APIRouter(
    prefix="/stacks",
    tags=["Stacks"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/", response_model=StackBasicResponse, response_model_exclude_none=True)
def create_stack(
    data: StackCreate,
    db: Session = Depends(get_db),
    user = Depends(admin_required)
):

    return stack_service.create_stack(
        db,
        data.name,
        user.id
    )


@router.get("/", response_model=StackListResponse, response_model_exclude_none=True)
def get_stacks(
    search: str | None = None,
    limit: int = 10,
    offset: int = 0,
    db: Session = Depends(get_db),
    user = Depends(get_current_user)
) -> StackListResponse:

    return stack_service.get_stacks(
        db,
        search,
        limit,
        offset
    )


@router.get("/{stack_id}", response_model=StackDetailResponse, response_model_exclude_none=True)
def get_stack(
    stack_id: int,
    db: Session = Depends(get_db),
    user = Depends(admin_required)
) -> StackDetailResponse:

    return stack_service.get_stack_by_id(
        db,
        stack_id
    )


@router.put("/{stack_id}", response_model=StackBasicResponse, response_model_exclude_none=True)
def update_stack(
    stack_id: int,
    data: StackUpdate,
    db: Session = Depends(get_db),
    user = Depends(get_current_user)
):

    return stack_service.update_stack(
        db,
        stack_id,
        data.name,
        user.id
    )


@router.delete("/{stack_id}")
def delete_stack(
    stack_id: int,
    db: Session = Depends(get_db),
    user = Depends(admin_required)
):

    return stack_service.delete_stack(
        db,
        stack_id,
        user.id
    )
