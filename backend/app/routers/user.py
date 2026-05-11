from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session

from app.database.session import SessionLocal
from app.dependencies.auth import get_current_user
from app.models.user import Role
from app.schemas.user import UserProfileResponse, UserProfilePatchRequest
from app.services import user_service

router = APIRouter(
    prefix="/users",
    tags=["Users"],
)

USER_PROFILE_PARTIAL_EXAMPLE = {
    "summary": "Partial update",
    "value": {
        "first_name": "John",
        "role": "Admin",
        "phone": "+91-9876543210",
        "address": {
            "city": "Chennai",
            "state": "Tamil Nadu"
        },
        "employment_details": {
            "designation": "Software Engineer",
            "department": "Engineering",
            "stack": ["Frontend", "Backend"]
        },
        "skills": ["React", "FastAPI"]
    }
}


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/{user_id}", response_model=UserProfileResponse, response_model_exclude_none=True)
def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
) -> UserProfileResponse:
    # Only admins can fetch arbitrary users; non-admins can only access themselves.
    current_role_value = getattr(current_user.role, "value", current_user.role)
    if (
        str(current_role_value) != str(Role.ADMIN.value)
        and current_user.id != user_id
    ):
        raise HTTPException(status_code=403, detail="Not authorized")

    return user_service.get_user_by_id(db, user_id)


@router.patch(
    "/{user_id}",
    response_model=UserProfileResponse,
    response_model_exclude_none=True,
    summary="Partial update user profile",
    description="Updates only the provided fields. Missing fields are not cleared."
)
def patch_user_profile(
    user_id: int,
    data: UserProfilePatchRequest = Body(
        ...,
        examples={"partial": USER_PROFILE_PARTIAL_EXAMPLE}
    ),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
) -> UserProfileResponse:
    current_role_value = getattr(current_user.role, "value", current_user.role)

    is_admin = str(current_role_value) == str(Role.ADMIN.value)
    if not is_admin and current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")

    if not is_admin and data.role is not None:
        raise HTTPException(status_code=403, detail="Role update not allowed")

    return user_service.patch_user_profile(db, user_id, data, updated_by=current_user.id)
