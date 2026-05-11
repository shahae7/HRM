from sqlalchemy import Column, Integer, String, Date, Text, Float, ForeignKey
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship

from app.database.base_model import BaseModel


class EmployeeProfile(BaseModel):
    __tablename__ = "employee_profiles"

    employee_id = Column(Integer, ForeignKey("employees.id"), unique=True, nullable=False)

    phone = Column(String, nullable=True)
    alternate_phone = Column(String, nullable=True)
    date_of_birth = Column(Date, nullable=True)
    gender = Column(String, nullable=True)
    marital_status = Column(String, nullable=True)
    professional_summary = Column(Text, nullable=True)

    employee = relationship("Employee", back_populates="profile")


class EmployeeAddress(BaseModel):
    __tablename__ = "employee_addresses"

    employee_id = Column(Integer, ForeignKey("employees.id"), unique=True, nullable=False)

    current_address = Column(String, nullable=True)
    permanent_address = Column(String, nullable=True)
    city = Column(String, nullable=True)
    state = Column(String, nullable=True)
    country = Column(String, nullable=True)
    pincode = Column(String, nullable=True)

    employee = relationship("Employee", back_populates="address")


class EmployeeEmploymentDetails(BaseModel):
    __tablename__ = "employee_employment_details"

    employee_id = Column(Integer, ForeignKey("employees.id"), unique=True, nullable=False)

    employment_type = Column(String, nullable=True)
    date_of_joining = Column(Date, nullable=True)
    work_location = Column(String, nullable=True)
    status = Column(String, nullable=True)
    reporting_manager_id = Column(Integer, nullable=True)
    reporting_manager_name = Column(String, nullable=True)
    stack = Column(JSONB, nullable=True)

    employee = relationship("Employee", back_populates="employment_details")


class EmployeeSkill(BaseModel):
    __tablename__ = "employee_skills"

    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)
    name = Column(String, nullable=False)

    employee = relationship("Employee", back_populates="skills")


class EmployeeExperience(BaseModel):
    __tablename__ = "employee_experiences"

    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)

    company_name = Column(String, nullable=True)
    designation = Column(String, nullable=True)
    start_date = Column(Date, nullable=True)
    end_date = Column(Date, nullable=True)
    description = Column(Text, nullable=True)

    employee = relationship("Employee", back_populates="experience")


class EmployeeProject(BaseModel):
    __tablename__ = "employee_projects"

    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)

    project_name = Column(String, nullable=True)
    role = Column(String, nullable=True)
    technologies = Column(JSONB, nullable=True)
    description = Column(Text, nullable=True)

    employee = relationship("Employee", back_populates="projects")


class EmployeeAsset(BaseModel):
    __tablename__ = "employee_assets"

    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)

    asset_id = Column(String, nullable=True)
    asset_name = Column(String, nullable=True)
    asset_type = Column(String, nullable=True)
    assigned_date = Column(Date, nullable=True)
    status = Column(String, nullable=True)

    employee = relationship("Employee", back_populates="assets")


class EmployeeEmergencyContact(BaseModel):
    __tablename__ = "employee_emergency_contacts"

    employee_id = Column(Integer, ForeignKey("employees.id"), unique=True, nullable=False)

    name = Column(String, nullable=True)
    relationship_name = Column(String, nullable=True)
    phone = Column(String, nullable=True)

    employee = relationship("Employee", back_populates="emergency_contact")


class EmployeeEducation(BaseModel):
    __tablename__ = "employee_educations"

    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)

    degree = Column(String, nullable=True)
    institution = Column(String, nullable=True)
    year_of_passing = Column(Integer, nullable=True)
    percentage = Column(Float, nullable=True)

    employee = relationship("Employee", back_populates="education")

