from __future__ import annotations

from datetime import date, datetime
from app.schemas.base import BaseSchema
from app.schemas.employee import EmployeeProfileResponse


class AdminAddress(BaseSchema):
    current_address: str | None = None
    permanent_address: str | None = None
    city: str | None = None
    state: str | None = None
    country: str | None = None
    pincode: str | None = None


class AdminEmploymentDetails(BaseSchema):
    designation: str | None = None
    department: str | None = None
    employment_type: str | None = None
    date_of_joining: date | None = None
    work_location: str | None = None
    status: str | None = None
    stack: list[str] = []


class AdminExperience(BaseSchema):
    company_name: str | None = None
    designation: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    description: str | None = None


class AdminProject(BaseSchema):
    project_name: str | None = None
    role: str | None = None
    technologies: list[str] = []
    description: str | None = None


class AdminAsset(BaseSchema):
    asset_id: str | None = None
    asset_name: str | None = None
    asset_type: str | None = None
    assigned_date: date | None = None
    status: str | None = None


class AdminEmergencyContact(BaseSchema):
    name: str | None = None
    relationship: str | None = None
    phone: str | None = None


class AdminEducation(BaseSchema):
    degree: str | None = None
    institution: str | None = None
    year_of_passing: int | None = None
    percentage: float | None = None


class AdminSystemInfo(BaseSchema):
    created_at: datetime | None = None
    updated_at: datetime | None = None


class UserProfileResponse(BaseSchema):
    user_id: int
    role: str
    first_name: str | None = None
    last_name: str | None = None
    full_name: str | None = None
    email: str | None = None
    phone: str | None = None
    alternate_phone: str | None = None
    date_of_birth: date | None = None
    gender: str | None = None
    marital_status: str | None = None
    address: AdminAddress | None = None
    employment_details: AdminEmploymentDetails | None = None
    professional_summary: str | None = None
    skills: list[str] = []
    experience: list[AdminExperience] = []
    projects: list[AdminProject] = []
    assets: list[AdminAsset] = []
    emergency_contact: AdminEmergencyContact | None = None
    education: list[AdminEducation] = []
    system_info: AdminSystemInfo | None = None
    employee_profile: EmployeeProfileResponse | None = None
    employee: EmployeeProfileResponse | None = None


class AdminAddressPatch(BaseSchema):
    current_address: str | None = None
    permanent_address: str | None = None
    city: str | None = None
    state: str | None = None
    country: str | None = None
    pincode: str | None = None


class AdminEmploymentDetailsPatch(BaseSchema):
    designation: str | None = None
    department: str | None = None
    employment_type: str | None = None
    date_of_joining: date | None = None
    work_location: str | None = None
    status: str | None = None
    stack: list[str] | None = None


class AdminExperiencePatch(BaseSchema):
    company_name: str | None = None
    designation: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    description: str | None = None


class AdminProjectPatch(BaseSchema):
    project_name: str | None = None
    role: str | None = None
    technologies: list[str] | None = None
    description: str | None = None


class AdminAssetPatch(BaseSchema):
    asset_id: str | None = None
    asset_name: str | None = None
    asset_type: str | None = None
    assigned_date: date | None = None
    status: str | None = None


class AdminEmergencyContactPatch(BaseSchema):
    name: str | None = None
    relationship: str | None = None
    phone: str | None = None


class AdminEducationPatch(BaseSchema):
    degree: str | None = None
    institution: str | None = None
    year_of_passing: int | None = None
    percentage: float | None = None


class UserProfilePatchRequest(BaseSchema):
    first_name: str | None = None
    last_name: str | None = None
    email: str | None = None
    role: str | None = None
    phone: str | None = None
    alternate_phone: str | None = None
    date_of_birth: date | None = None
    gender: str | None = None
    marital_status: str | None = None
    address: AdminAddressPatch | None = None
    employment_details: AdminEmploymentDetailsPatch | None = None
    professional_summary: str | None = None
    skills: list[str] | None = None
    experience: list[AdminExperiencePatch] | None = None
    projects: list[AdminProjectPatch] | None = None
    assets: list[AdminAssetPatch] | None = None
    emergency_contact: AdminEmergencyContactPatch | None = None
    education: list[AdminEducationPatch] | None = None

    model_config = {
        "json_schema_extra": {
            "example": {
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
                "skills": ["React", "FastAPI"],
                "projects": [
                    {
                        "project_name": "Attendance Management System",
                        "role": "Backend Developer",
                        "technologies": ["FastAPI", "PostgreSQL"],
                        "description": "Designed and developed APIs."
                    }
                ]
            }
        }
    }
