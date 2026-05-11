from sqlalchemy.orm import Session, selectinload, joinedload
from fastapi import HTTPException
from app.models.employee import Employee
from app.models.employee_profile import (
    EmployeeProfile,
    EmployeeAddress,
    EmployeeEmploymentDetails,
    EmployeeSkill,
    EmployeeExperience,
    EmployeeProject,
    EmployeeAsset,
    EmployeeEmergencyContact,
    EmployeeEducation
)
from app.models.department import Department
from app.models.stack import Stack
from app.models.user import User
from app.schemas.employee import EmployeeProfileResponse
from app.core.security import hash_password
from app.utils.password import generate_password
from app.utils.email import send_email_template
from app.utils.pagination import paginate
import logging
from sqlalchemy import or_, func

logger = logging.getLogger(__name__)


async def create_employee(db: Session, data, admin_id):

    existing_user = db.query(User).filter(User.email == data.email).first()
    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="This is an existing email use another email"
        )

    password = generate_password()
    full_name = f"{data.first_name} {data.last_name}".strip()
    email_context = {
        "full_name": full_name,
        "email": data.email,
        "password": password
    }

    try:
        user = User(
            first_name=data.first_name,
            last_name=data.last_name,
            email=data.email,
            password=hash_password(password),
            role="EMPLOYEE"
        )

        db.add(user)
        db.flush()

        emp = Employee(
            name=full_name,
            first_name=data.first_name,
            last_name=data.last_name,
            email=data.email,
            designation=data.designation,
            department_id=data.department_id,
            stack_id=data.stack_id,
            user_id=user.id,
            created_by=admin_id
        )

        db.add(emp)
        db.flush()

        _upsert_employee_profile(db, emp, data, admin_id)
        db.commit()
        db.refresh(emp)
        _expire_employee_relationships(db, emp)
    except Exception:
        db.rollback()
        raise

    try:
        await send_email_template(
            data.email,
            "Employee Account Created",
            "employee_account_created.html",
            email_context
        )
    except Exception:
        logger.exception("Failed to send employee account email for %s", data.email)

    return build_employee_response(emp)


def _get_employee_query(db: Session):
    return db.query(Employee).options(
        joinedload(Employee.department),
        joinedload(Employee.stack),
        selectinload(Employee.profile),
        selectinload(Employee.address),
        selectinload(Employee.employment_details),
        selectinload(Employee.skills),
        selectinload(Employee.experience),
        selectinload(Employee.projects),
        selectinload(Employee.assets),
        selectinload(Employee.emergency_contact),
        selectinload(Employee.education)
    )


def _get_employee_with_profile(db: Session, emp_id: int):
    return _get_employee_query(db).filter(
        Employee.id == emp_id,
        Employee.deleted == 0
    ).first()


def get_employee_profile_by_user_id(db: Session, user_id: int):
    emp = _get_employee_query(db).filter(
        Employee.user_id == user_id,
        Employee.deleted == 0
    ).first()
    if not emp:
        return None
    return build_employee_response(emp)

def _safe(obj, field: str, default=None):
    return getattr(obj, field, default) if obj else default


def _active_one(obj):
    return obj if obj and obj.deleted == 0 else None


def _expire_employee_relationships(db: Session, emp: Employee):
    db.expire(emp, [
        "department",
        "stack",
        "profile",
        "address",
        "employment_details",
        "skills",
        "experience",
        "projects",
        "assets",
        "emergency_contact",
        "education"
    ])

def _active_items(items):
    return [item for item in items or [] if item.deleted == 0]


def build_employee_response(emp: Employee):
    full_name = emp.name or f"{emp.first_name} {emp.last_name}".strip()

    profile = _active_one(getattr(emp, "profile", None))
    address = _active_one(getattr(emp, "address", None))
    employment_details = _active_one(getattr(emp, "employment_details", None))

    skills = _active_items(emp.skills)
    experience = _active_items(emp.experience)
    projects = _active_items(emp.projects)
    assets = _active_items(emp.assets)
    education = _active_items(emp.education)
    emergency_contact = _active_one(getattr(emp, "emergency_contact", None))

    stack_list = (
        employment_details.stack
        if employment_details and employment_details.stack
        else ([emp.stack.name] if emp.stack else [])
    )

    return EmployeeProfileResponse.model_validate({
        "employee_id": emp.id,
        "first_name": emp.first_name,
        "last_name": emp.last_name,
        "full_name": full_name,
        "email": emp.email,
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
            "designation": emp.designation,
            "department": _safe(emp.department, "name"),
            "employment_type": _safe(employment_details, "employment_type"),
            "date_of_joining": _safe(employment_details, "date_of_joining"),
            "work_location": _safe(employment_details, "work_location"),
            "status": _safe(employment_details, "status"),
            "stack": stack_list,
            "reporting_manager": {
                "manager_id": _safe(employment_details, "reporting_manager_id"),
                "manager_name": _safe(employment_details, "reporting_manager_name")
            } if employment_details else None
        },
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
            "name": _safe(emergency_contact, "name"),
            "relationship": _safe(emergency_contact, "relationship_name"),
            "phone": _safe(emergency_contact, "phone")
        } if emergency_contact else None,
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
            "created_at": emp.created_at,
            "updated_at": emp.updated_at
        }
    })


def _soft_delete_list(items, user_id: int):
    for item in items:
        if item.deleted == 0:
            item.deleted = 1
            item.updated_by = user_id


def _upsert_profile(emp: Employee, data, user_id: int):
    if not emp.profile or emp.profile.deleted != 0:
        emp.profile = EmployeeProfile(employee_id=emp.id, created_by=user_id)
    profile = emp.profile
    profile.phone = data.phone
    profile.alternate_phone = data.alternate_phone
    profile.date_of_birth = data.date_of_birth
    profile.gender = data.gender
    profile.marital_status = data.marital_status
    profile.professional_summary = data.professional_summary
    profile.updated_by = user_id


def _upsert_address(emp: Employee, data, user_id: int):
    address_data = data.address
    if address_data is None:
        return
    if not emp.address or emp.address.deleted != 0:
        emp.address = EmployeeAddress(employee_id=emp.id, created_by=user_id)
    address = emp.address
    address.current_address = address_data.current_address
    address.permanent_address = address_data.permanent_address
    address.city = address_data.city
    address.state = address_data.state
    address.country = address_data.country
    address.pincode = address_data.pincode
    address.updated_by = user_id


def _upsert_employment(emp: Employee, data, user_id: int):
    employment_data = data.employment_details
    if employment_data is None:
        return
    if not emp.employment_details or emp.employment_details.deleted != 0:
        emp.employment_details = EmployeeEmploymentDetails(employee_id=emp.id, created_by=user_id)
    employment = emp.employment_details
    employment.employment_type = employment_data.employment_type
    employment.date_of_joining = employment_data.date_of_joining
    employment.work_location = employment_data.work_location
    employment.status = employment_data.status
    employment.stack = employment_data.stack
    reporting_manager = employment_data.reporting_manager
    if reporting_manager is not None:
        employment.reporting_manager_id = getattr(reporting_manager, "manager_id", None)
        employment.reporting_manager_name = getattr(reporting_manager, "manager_name", None)
    employment.updated_by = user_id


def _upsert_skills(db: Session, emp: Employee, data, user_id: int):
    skills = data.skills
    if skills is None:
        return
    _soft_delete_list(emp.skills or [], user_id)
    for name in skills or []:
        if not name:
            continue
        db.add(EmployeeSkill(employee_id=emp.id, name=name, created_by=user_id))


def _upsert_experience(db: Session, emp: Employee, data, user_id: int):
    experience = data.experience
    if experience is None:
        return
    _soft_delete_list(emp.experience or [], user_id)
    for item in experience or []:
        db.add(EmployeeExperience(
            employee_id=emp.id,
            company_name=item.company_name,
            designation=item.designation,
            start_date=item.start_date,
            end_date=item.end_date,
            description=item.description,
            created_by=user_id
        ))


def _upsert_projects(db: Session, emp: Employee, data, user_id: int):
    projects = data.projects
    if projects is None:
        return
    _soft_delete_list(emp.projects or [], user_id)
    for item in projects or []:
        db.add(EmployeeProject(
            employee_id=emp.id,
            project_name=item.project_name,
            role=item.role,
            technologies=item.technologies,
            description=item.description,
            created_by=user_id
        ))


def _upsert_assets(db: Session, emp: Employee, data, user_id: int):
    assets = data.assets
    if assets is None:
        return
    _soft_delete_list(emp.assets or [], user_id)
    for item in assets or []:
        db.add(EmployeeAsset(
            employee_id=emp.id,
            asset_id=item.asset_id,
            asset_name=item.asset_name,
            asset_type=item.asset_type,
            assigned_date=item.assigned_date,
            status=item.status,
            created_by=user_id
        ))


def _upsert_emergency(emp: Employee, data, user_id: int):
    emergency = data.emergency_contact
    if emergency is None:
        return
    if not emp.emergency_contact or emp.emergency_contact.deleted != 0:
        emp.emergency_contact = EmployeeEmergencyContact(employee_id=emp.id, created_by=user_id)
    contact = emp.emergency_contact
    contact.name = emergency.name
    contact.relationship_name = emergency.relationship
    contact.phone = emergency.phone
    contact.updated_by = user_id


def _upsert_education(db: Session, emp: Employee, data, user_id: int):
    education = data.education
    if education is None:
        return
    _soft_delete_list(emp.education or [], user_id)
    for item in education or []:
        db.add(EmployeeEducation(
            employee_id=emp.id,
            degree=item.degree,
            institution=item.institution,
            year_of_passing=item.year_of_passing,
            percentage=item.percentage,
            created_by=user_id
        ))


def _upsert_employee_profile(db: Session, emp: Employee, data, user_id: int):
    _upsert_profile(emp, data, user_id)
    _upsert_address(emp, data, user_id)
    _upsert_employment(emp, data, user_id)
    _upsert_skills(db, emp, data, user_id)
    _upsert_experience(db, emp, data, user_id)
    _upsert_projects(db, emp, data, user_id)
    _upsert_assets(db, emp, data, user_id)
    _upsert_emergency(emp, data, user_id)
    _upsert_education(db, emp, data, user_id)


def get_employees(db: Session, search, limit, offset):

    query = db.query(
        Employee.id,
        Employee.name,
        Employee.email,
        Employee.user_id,
        Employee.designation,
        Department.name.label("department"),
        Stack.name.label("stack"),
        Employee.created_at
    ).outerjoin(
        Department, Employee.department_id == Department.id
    ).outerjoin(
        Stack, Employee.stack_id == Stack.id
    ).filter(
        Employee.deleted == 0
    )

    if search:
        query = query.filter(
            or_(
                Employee.name.ilike(f"%{search}%"),
                Employee.designation.ilike(f"%{search}%"),
                Department.name.ilike(f"%{search}%"),
                Stack.name.ilike(f"%{search}%")
            )
        )

    page = paginate(query.order_by(Employee.created_at.desc()), limit, offset)

    data = [
        {
            "id": row.id,
            "name": row.name,
            "email": row.email,
            "user_id": row.user_id,
            "designation": row.designation,
            "department": row.department,
            "stack": row.stack,
            "created_at": row.created_at
        }
        for row in page["data"]
    ]

    return {
        "total": page["total"],
        "total_count": page["total_count"],
        "limit": page["limit"],
        "offset": page["offset"],
        "data": data
    }


def get_employee_by_id(db: Session, emp_id):

    emp = _get_employee_with_profile(db, emp_id)
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")

    return build_employee_response(emp)


def get_employee_profile_for_user(db: Session, user_id: int):
    emp = _get_employee_query(db).filter(
        Employee.user_id == user_id,
        Employee.deleted == 0
    ).first()
    if not emp:
        return None
    return build_employee_response(emp)


def _set_if_present(obj, field: str, data, fields_set: set[str]):
    if field in fields_set:
        setattr(obj, field, getattr(data, field))


def _patch_profile(emp: Employee, data, user_id: int):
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
    if not emp.profile or emp.profile.deleted != 0:
        emp.profile = EmployeeProfile(employee_id=emp.id, created_by=user_id)
    profile = emp.profile
    for field in profile_fields:
        _set_if_present(profile, field, data, fields)
    profile.updated_by = user_id


def _patch_address(emp: Employee, data, user_id: int):
    if "address" not in data.model_fields_set:
        return
    if data.address is None:
        if emp.address and emp.address.deleted == 0:
            emp.address.deleted = 1
            emp.address.updated_by = user_id
        return
    if not emp.address or emp.address.deleted != 0:
        emp.address = EmployeeAddress(employee_id=emp.id, created_by=user_id)
    address = emp.address
    for field in data.address.model_fields_set:
        setattr(address, field, getattr(data.address, field))
    address.updated_by = user_id


def _patch_employment(emp: Employee, data, user_id: int):
    if "employment_details" not in data.model_fields_set:
        return
    if data.employment_details is None:
        if emp.employment_details and emp.employment_details.deleted == 0:
            emp.employment_details.deleted = 1
            emp.employment_details.updated_by = user_id
        return
    if not emp.employment_details or emp.employment_details.deleted != 0:
        emp.employment_details = EmployeeEmploymentDetails(employee_id=emp.id, created_by=user_id)
    employment = emp.employment_details
    for field in data.employment_details.model_fields_set:
        if field == "reporting_manager":
            reporting = data.employment_details.reporting_manager
            if reporting is None:
                employment.reporting_manager_id = None
                employment.reporting_manager_name = None
            else:
                if "manager_id" in reporting.model_fields_set:
                    employment.reporting_manager_id = reporting.manager_id
                if "manager_name" in reporting.model_fields_set:
                    employment.reporting_manager_name = reporting.manager_name
        else:
            setattr(employment, field, getattr(data.employment_details, field))
    employment.updated_by = user_id


def _patch_skills(db: Session, emp: Employee, data, user_id: int):
    if "skills" not in data.model_fields_set:
        return
    _soft_delete_list(emp.skills or [], user_id)
    for name in data.skills or []:
        if not name:
            continue
        db.add(EmployeeSkill(employee_id=emp.id, name=name, created_by=user_id))


def _patch_experience(db: Session, emp: Employee, data, user_id: int):
    if "experience" not in data.model_fields_set:
        return
    _soft_delete_list(emp.experience or [], user_id)
    for item in data.experience or []:
        db.add(EmployeeExperience(
            employee_id=emp.id,
            company_name=item.company_name,
            designation=item.designation,
            start_date=item.start_date,
            end_date=item.end_date,
            description=item.description,
            created_by=user_id
        ))


def _patch_projects(db: Session, emp: Employee, data, user_id: int):
    if "projects" not in data.model_fields_set:
        return
    _soft_delete_list(emp.projects or [], user_id)
    for item in data.projects or []:
        db.add(EmployeeProject(
            employee_id=emp.id,
            project_name=item.project_name,
            role=item.role,
            technologies=item.technologies,
            description=item.description,
            created_by=user_id
        ))


def _patch_assets(db: Session, emp: Employee, data, user_id: int):
    if "assets" not in data.model_fields_set:
        return
    _soft_delete_list(emp.assets or [], user_id)
    for item in data.assets or []:
        db.add(EmployeeAsset(
            employee_id=emp.id,
            asset_id=item.asset_id,
            asset_name=item.asset_name,
            asset_type=item.asset_type,
            assigned_date=item.assigned_date,
            status=item.status,
            created_by=user_id
        ))


def _patch_emergency(emp: Employee, data, user_id: int):
    if "emergency_contact" not in data.model_fields_set:
        return
    if data.emergency_contact is None:
        if emp.emergency_contact and emp.emergency_contact.deleted == 0:
            emp.emergency_contact.deleted = 1
            emp.emergency_contact.updated_by = user_id
        return
    if not emp.emergency_contact or emp.emergency_contact.deleted != 0:
        emp.emergency_contact = EmployeeEmergencyContact(employee_id=emp.id, created_by=user_id)
    contact = emp.emergency_contact
    for field in data.emergency_contact.model_fields_set:
        if field == "relationship":
            contact.relationship_name = data.emergency_contact.relationship
        else:
            setattr(contact, field, getattr(data.emergency_contact, field))
    contact.updated_by = user_id


def _patch_education(db: Session, emp: Employee, data, user_id: int):
    if "education" not in data.model_fields_set:
        return
    _soft_delete_list(emp.education or [], user_id)
    for item in data.education or []:
        db.add(EmployeeEducation(
            employee_id=emp.id,
            degree=item.degree,
            institution=item.institution,
            year_of_passing=item.year_of_passing,
            percentage=item.percentage,
            created_by=user_id
        ))


def patch_employee_profile(db: Session, emp_id: int, data, user_id: int):
    emp = _get_employee_with_profile(db, emp_id)
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")

    fields = data.model_fields_set
    if "first_name" in fields:
        emp.first_name = data.first_name
    if "last_name" in fields:
        emp.last_name = data.last_name
    if "designation" in fields:
        emp.designation = data.designation
    if "department_id" in fields:
        emp.department_id = data.department_id
    if "stack_id" in fields:
        emp.stack_id = data.stack_id

    if "first_name" in fields or "last_name" in fields:
        emp.name = f"{emp.first_name or ''} {emp.last_name or ''}".strip()

    _patch_profile(emp, data, user_id)
    _patch_address(emp, data, user_id)
    _patch_employment(emp, data, user_id)
    _patch_skills(db, emp, data, user_id)
    _patch_experience(db, emp, data, user_id)
    _patch_projects(db, emp, data, user_id)
    _patch_assets(db, emp, data, user_id)
    _patch_emergency(emp, data, user_id)
    _patch_education(db, emp, data, user_id)

    emp.updated_by = user_id
    db.commit()
    db.refresh(emp)
    _expire_employee_relationships(db, emp)
    return build_employee_response(emp)


def delete_employee(db: Session, emp_id, user_id):

    emp = db.query(Employee).filter(
        Employee.id == emp_id,
        Employee.deleted == 0
    ).first()

    if not emp:
        return None

    emp.deleted = 1
    emp.updated_by = user_id

    db.commit()

    return emp
