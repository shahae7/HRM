from __future__ import annotations

from datetime import date, datetime
from app.schemas.base import BaseSchema


class EmployeeCreate(BaseSchema):

    first_name: str
    last_name: str
    email: str
    designation: str
    department_id: int
    stack_id: int
    phone: str | None = None
    alternate_phone: str | None = None
    date_of_birth: date | None = None
    gender: str | None = None
    marital_status: str | None = None
    address: EmployeeAddressUpsert | None = None
    employment_details: EmploymentDetailsUpsert | None = None
    professional_summary: str | None = None
    skills: list[str] = []
    experience: list[EmployeeExperienceUpsert] = []
    projects: list[EmployeeProjectUpsert] = []
    assets: list[EmployeeAssetUpsert] = []
    emergency_contact: EmergencyContactUpsert | None = None
    education: list[EducationUpsert] = []


class EmployeeResponse(BaseSchema):

    id: int
    name: str
    first_name: str
    last_name: str
    designation: str | None
    department_id: int
    stack_id: int
    created_by: int

class EmployeeAddressUpsert(BaseSchema):
    current_address: str | None = None
    permanent_address: str | None = None
    city: str | None = None
    state: str | None = None
    country: str | None = None
    pincode: str | None = None


class ReportingManagerUpsert(BaseSchema):
    manager_id: int | None = None
    manager_name: str | None = None


class EmploymentDetailsUpsert(BaseSchema):
    employment_type: str | None = None
    date_of_joining: date | None = None
    work_location: str | None = None
    status: str | None = None
    stack: list[str] = []
    reporting_manager: ReportingManagerUpsert | None = None


class EmployeeExperienceUpsert(BaseSchema):
    company_name: str | None = None
    designation: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    description: str | None = None


class EmployeeProjectUpsert(BaseSchema):
    project_name: str | None = None
    role: str | None = None
    technologies: list[str] = []
    description: str | None = None


class EmployeeAssetUpsert(BaseSchema):
    asset_id: str | None = None
    asset_name: str | None = None
    asset_type: str | None = None
    assigned_date: date | None = None
    status: str | None = None


class EmergencyContactUpsert(BaseSchema):
    name: str | None = None
    relationship: str | None = None
    phone: str | None = None


class EducationUpsert(BaseSchema):
    degree: str | None = None
    institution: str | None = None
    year_of_passing: int | None = None
    percentage: float | None = None

class EmployeeAddress(BaseSchema):
    current_address: str | None = None
    permanent_address: str | None = None
    city: str | None = None
    state: str | None = None
    country: str | None = None
    pincode: str | None = None


class ReportingManager(BaseSchema):
    manager_id: int | None = None
    manager_name: str | None = None


class EmploymentDetails(BaseSchema):
    designation: str | None = None
    department: str | None = None
    employment_type: str | None = None
    date_of_joining: date | None = None
    work_location: str | None = None
    status: str | None = None
    stack: list[str] = []
    reporting_manager: ReportingManager | None = None


class EmployeeExperience(BaseSchema):
    company_name: str | None = None
    designation: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    description: str | None = None


class EmployeeProject(BaseSchema):
    project_name: str | None = None
    role: str | None = None
    technologies: list[str] = []
    description: str | None = None


class EmployeeAsset(BaseSchema):
    asset_id: str | None = None
    asset_name: str | None = None
    asset_type: str | None = None
    assigned_date: date | None = None
    status: str | None = None


class EmergencyContact(BaseSchema):
    name: str | None = None
    relationship: str | None = None
    phone: str | None = None


class EducationItem(BaseSchema):
    degree: str | None = None
    institution: str | None = None
    year_of_passing: int | None = None
    percentage: float | None = None


class EmployeeSystemInfo(BaseSchema):
    created_at: datetime | None = None
    updated_at: datetime | None = None


class EmployeeProfileResponse(BaseSchema):
    employee_id: int
    first_name: str | None = None
    last_name: str | None = None
    full_name: str | None = None
    email: str | None = None
    phone: str | None = None
    alternate_phone: str | None = None
    date_of_birth: date | None = None
    gender: str | None = None
    marital_status: str | None = None
    address: EmployeeAddress | None = None
    employment_details: EmploymentDetails | None = None
    professional_summary: str | None = None
    skills: list[str] = []
    experience: list[EmployeeExperience] = []
    projects: list[EmployeeProject] = []
    assets: list[EmployeeAsset] = []
    emergency_contact: EmergencyContact | None = None
    education: list[EducationItem] = []
    system_info: EmployeeSystemInfo | None = None


class EmployeeListItem(BaseSchema):
    id: int
    name: str
    email: str | None
    user_id: int | None
    designation: str | None
    department: str | None
    stack: str | None
    created_at: datetime


class EmployeeListResponse(BaseSchema):
    total: int
    total_count: int
    limit: int
    offset: int
    data: list[EmployeeListItem]


class EmployeeAddressPatch(BaseSchema):
    current_address: str | None = None
    permanent_address: str | None = None
    city: str | None = None
    state: str | None = None
    country: str | None = None
    pincode: str | None = None


class ReportingManagerPatch(BaseSchema):
    manager_id: int | None = None
    manager_name: str | None = None


class EmploymentDetailsPatch(BaseSchema):
    employment_type: str | None = None
    date_of_joining: date | None = None
    work_location: str | None = None
    status: str | None = None
    stack: list[str] | None = None
    reporting_manager: ReportingManagerPatch | None = None


class EmployeeExperiencePatch(BaseSchema):
    company_name: str | None = None
    designation: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    description: str | None = None


class EmployeeProjectPatch(BaseSchema):
    project_name: str | None = None
    role: str | None = None
    technologies: list[str] | None = None
    description: str | None = None


class EmployeeAssetPatch(BaseSchema):
    asset_id: str | None = None
    asset_name: str | None = None
    asset_type: str | None = None
    assigned_date: date | None = None
    status: str | None = None


class EmergencyContactPatch(BaseSchema):
    name: str | None = None
    relationship: str | None = None
    phone: str | None = None


class EducationPatch(BaseSchema):
    degree: str | None = None
    institution: str | None = None
    year_of_passing: int | None = None
    percentage: float | None = None


class EmployeeProfilePatchRequest(BaseSchema):
    first_name: str | None = None
    last_name: str | None = None
    designation: str | None = None
    department_id: int | None = None
    stack_id: int | None = None
    phone: str | None = None
    alternate_phone: str | None = None
    date_of_birth: date | None = None
    gender: str | None = None
    marital_status: str | None = None
    address: EmployeeAddressPatch | None = None
    employment_details: EmploymentDetailsPatch | None = None
    professional_summary: str | None = None
    skills: list[str] | None = None
    experience: list[EmployeeExperiencePatch] | None = None
    projects: list[EmployeeProjectPatch] | None = None
    assets: list[EmployeeAssetPatch] | None = None
    emergency_contact: EmergencyContactPatch | None = None
    education: list[EducationPatch] | None = None

    model_config = {
        "json_schema_extra": {
            "example": {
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
                "skills": ["FastAPI", "PostgreSQL"],
                "experience": [
                    {
                        "company_name": "ABC Tech",
                        "designation": "Junior Developer",
                        "start_date": "2021-06-01",
                        "end_date": "2022-12-31",
                        "description": "Worked on frontend development using React."
                    }
                ]
            }
        }
    }
