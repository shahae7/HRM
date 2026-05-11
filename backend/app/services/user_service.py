from fastapi import HTTPException
from sqlalchemy.orm import Session, selectinload

from app.models.user import User, Role
from app.models.admin_profile import (
    AdminProfile,
    AdminAddress,
    AdminEmploymentDetails,
    AdminSkill,
    AdminExperience,
    AdminProject,
    AdminAsset,
    AdminEmergencyContact,
    AdminEducation
)
from app.schemas.user import UserProfileResponse


def _get_user_with_profile(db: Session, user_id: int):
    return db.query(User).options(
        selectinload(User.admin_profile),
        selectinload(User.admin_address),
        selectinload(User.admin_employment_details),
        selectinload(User.admin_skills),
        selectinload(User.admin_experience),
        selectinload(User.admin_projects),
        selectinload(User.admin_assets),
        selectinload(User.admin_emergency_contact),
        selectinload(User.admin_education)
    ).filter(
        User.id == user_id,
        User.deleted == 0
    ).first()


def _safe(obj, field: str, default=None):
    return getattr(obj, field, default) if obj else default


def _active_one(obj):
    return obj if obj and obj.deleted == 0 else None


def _active_items(items):
    return [item for item in items or [] if item.deleted == 0]


def build_user_response(user: User):
    profile = _active_one(getattr(user, "admin_profile", None))
    address = _active_one(getattr(user, "admin_address", None))
    employment = _active_one(getattr(user, "admin_employment_details", None))
    emergency = _active_one(getattr(user, "admin_emergency_contact", None))

    skills = _active_items(user.admin_skills)
    experience = _active_items(user.admin_experience)
    projects = _active_items(user.admin_projects)
    assets = _active_items(user.admin_assets)
    education = _active_items(user.admin_education)

    full_name = f"{user.first_name or ''} {user.last_name or ''}".strip() or None

    return UserProfileResponse.model_validate({
        "user_id": user.id,
        "role": str(getattr(user.role, "value", user.role)),
        "first_name": user.first_name,
        "last_name": user.last_name,
        "full_name": full_name,
        "email": user.email,
        "phone": _safe(profile, "phone"),
        "alternate_phone": _safe(profile, "alternate_phone"),
        "date_of_birth": _safe(profile, "date_of_birth"),
        "gender": _safe(profile, "gender"),
        "marital_status": _safe(profile, "marital_status"),
        "address": {
            "current_address": _safe(address, "current_address"),
            "permanent_address": _safe(address, "permanent_address"),
            "city": _safe(address, "city"),
            "state": _safe(address, "state"),
            "country": _safe(address, "country"),
            "pincode": _safe(address, "pincode")
        } if address else None,
        "employment_details": {
            "designation": _safe(employment, "designation"),
            "department": _safe(employment, "department"),
            "employment_type": _safe(employment, "employment_type"),
            "date_of_joining": _safe(employment, "date_of_joining"),
            "work_location": _safe(employment, "work_location"),
            "status": _safe(employment, "status"),
            "stack": _safe(employment, "stack", [])
        } if employment else None,
        "professional_summary": _safe(profile, "professional_summary"),
        "skills": [s.name for s in skills],
        "experience": [
            {
                "company_name": e.company_name,
                "designation": e.designation,
                "start_date": e.start_date,
                "end_date": e.end_date,
                "description": e.description
            }
            for e in experience
        ],
        "projects": [
            {
                "project_name": p.project_name,
                "role": p.role,
                "technologies": p.technologies or [],
                "description": p.description
            }
            for p in projects
        ],
        "assets": [
            {
                "asset_id": a.asset_id,
                "asset_name": a.asset_name,
                "asset_type": a.asset_type,
                "assigned_date": a.assigned_date,
                "status": a.status
            }
            for a in assets
        ],
        "emergency_contact": {
            "name": _safe(emergency, "name"),
            "relationship": _safe(emergency, "relationship_name"),
            "phone": _safe(emergency, "phone")
        } if emergency else None,
        "education": [
            {
                "degree": ed.degree,
                "institution": ed.institution,
                "year_of_passing": ed.year_of_passing,
                "percentage": ed.percentage
            }
            for ed in education
        ],
        "system_info": {
            "created_at": user.created_at,
            "updated_at": user.updated_at
        }
    })


def get_user_by_id(db: Session, user_id: int):
    user = _get_user_with_profile(db, user_id)

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return build_user_response(user)


def _soft_delete_list(items, user_id: int):
    for item in items:
        if item.deleted == 0:
            item.deleted = 1
            item.updated_by = user_id


def _set_if_present(obj, field: str, data, fields_set: set[str]):
    if field in fields_set:
        setattr(obj, field, getattr(data, field))


def _patch_profile(user: User, data, updated_by: int):
    fields = data.model_fields_set
    profile_fields = {
        "phone",
        "alternate_phone",
        "date_of_birth",
        "gender",
        "marital_status",
        "professional_summary"
    }
    if not (fields & profile_fields):
        return
    if not user.admin_profile or user.admin_profile.deleted != 0:
        user.admin_profile = AdminProfile(user_id=user.id, created_by=updated_by)
    profile = user.admin_profile
    for field in profile_fields:
        _set_if_present(profile, field, data, fields)
    profile.updated_by = updated_by


def _patch_address(user: User, data, updated_by: int):
    if "address" not in data.model_fields_set:
        return
    if data.address is None:
        if user.admin_address and user.admin_address.deleted == 0:
            user.admin_address.deleted = 1
            user.admin_address.updated_by = updated_by
        return
    if not user.admin_address or user.admin_address.deleted != 0:
        user.admin_address = AdminAddress(user_id=user.id, created_by=updated_by)
    address = user.admin_address
    for field in data.address.model_fields_set:
        setattr(address, field, getattr(data.address, field))
    address.updated_by = updated_by


def _patch_employment(user: User, data, updated_by: int):
    if "employment_details" not in data.model_fields_set:
        return
    if data.employment_details is None:
        if user.admin_employment_details and user.admin_employment_details.deleted == 0:
            user.admin_employment_details.deleted = 1
            user.admin_employment_details.updated_by = updated_by
        return
    if not user.admin_employment_details or user.admin_employment_details.deleted != 0:
        user.admin_employment_details = AdminEmploymentDetails(user_id=user.id, created_by=updated_by)
    employment = user.admin_employment_details
    for field in data.employment_details.model_fields_set:
        setattr(employment, field, getattr(data.employment_details, field))
    employment.updated_by = updated_by


def _patch_skills(db: Session, user: User, data, updated_by: int):
    if "skills" not in data.model_fields_set:
        return
    _soft_delete_list(user.admin_skills or [], updated_by)
    for name in data.skills or []:
        if not name:
            continue
        db.add(AdminSkill(user_id=user.id, name=name, created_by=updated_by))


def _patch_experience(db: Session, user: User, data, updated_by: int):
    if "experience" not in data.model_fields_set:
        return
    _soft_delete_list(user.admin_experience or [], updated_by)
    for item in data.experience or []:
        db.add(AdminExperience(
            user_id=user.id,
            company_name=item.company_name,
            designation=item.designation,
            start_date=item.start_date,
            end_date=item.end_date,
            description=item.description,
            created_by=updated_by
        ))


def _patch_projects(db: Session, user: User, data, updated_by: int):
    if "projects" not in data.model_fields_set:
        return
    _soft_delete_list(user.admin_projects or [], updated_by)
    for item in data.projects or []:
        db.add(AdminProject(
            user_id=user.id,
            project_name=item.project_name,
            role=item.role,
            technologies=item.technologies,
            description=item.description,
            created_by=updated_by
        ))


def _patch_assets(db: Session, user: User, data, updated_by: int):
    if "assets" not in data.model_fields_set:
        return
    _soft_delete_list(user.admin_assets or [], updated_by)
    for item in data.assets or []:
        db.add(AdminAsset(
            user_id=user.id,
            asset_id=item.asset_id,
            asset_name=item.asset_name,
            asset_type=item.asset_type,
            assigned_date=item.assigned_date,
            status=item.status,
            created_by=updated_by
        ))


def _patch_emergency(user: User, data, updated_by: int):
    if "emergency_contact" not in data.model_fields_set:
        return
    if data.emergency_contact is None:
        if user.admin_emergency_contact and user.admin_emergency_contact.deleted == 0:
            user.admin_emergency_contact.deleted = 1
            user.admin_emergency_contact.updated_by = updated_by
        return
    if not user.admin_emergency_contact or user.admin_emergency_contact.deleted != 0:
        user.admin_emergency_contact = AdminEmergencyContact(user_id=user.id, created_by=updated_by)
    contact = user.admin_emergency_contact
    for field in data.emergency_contact.model_fields_set:
        if field == "relationship":
            setattr(contact, "relationship_name", getattr(data.emergency_contact, field))
        else:
            setattr(contact, field, getattr(data.emergency_contact, field))
    contact.updated_by = updated_by


def _patch_education(db: Session, user: User, data, updated_by: int):
    if "education" not in data.model_fields_set:
        return
    _soft_delete_list(user.admin_education or [], updated_by)
    for item in data.education or []:
        db.add(AdminEducation(
            user_id=user.id,
            degree=item.degree,
            institution=item.institution,
            year_of_passing=item.year_of_passing,
            percentage=item.percentage,
            created_by=updated_by
        ))


def patch_user_profile(db: Session, user_id: int, data, updated_by: int):
    user = _get_user_with_profile(db, user_id)

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    fields = data.model_fields_set
    if "first_name" in fields:
        user.first_name = data.first_name
    if "last_name" in fields:
        user.last_name = data.last_name
    if "email" in fields:
        if data.email is not None:
            existing = db.query(User).filter(
                User.id != user_id,
                User.email == data.email,
                User.deleted == 0
            ).first()
            if existing:
                raise HTTPException(status_code=400, detail="Email already in use")
            user.email = data.email
    if "role" in fields:
        if data.role is not None:
            try:
                user.role = Role(data.role)
            except Exception:
                raise HTTPException(status_code=400, detail="Invalid role")

    _patch_profile(user, data, updated_by)
    _patch_address(user, data, updated_by)
    _patch_employment(user, data, updated_by)
    _patch_skills(db, user, data, updated_by)
    _patch_experience(db, user, data, updated_by)
    _patch_projects(db, user, data, updated_by)
    _patch_assets(db, user, data, updated_by)
    _patch_emergency(user, data, updated_by)
    _patch_education(db, user, data, updated_by)

    user.updated_by = updated_by
    db.commit()
    db.refresh(user)
    return build_user_response(user)
