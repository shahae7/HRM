from sqlalchemy import Column, Integer, String, Date, Text, Float, ForeignKey
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship

from app.database.base_model import BaseModel


class AdminProfile(BaseModel):
    __tablename__ = "admin_profiles"

    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)

    phone = Column(String, nullable=True)
    alternate_phone = Column(String, nullable=True)
    date_of_birth = Column(Date, nullable=True)
    gender = Column(String, nullable=True)
    marital_status = Column(String, nullable=True)
    professional_summary = Column(Text, nullable=True)

    user = relationship("User", back_populates="admin_profile", foreign_keys=[user_id])


class AdminAddress(BaseModel):
    __tablename__ = "admin_addresses"

    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)

    current_address = Column(String, nullable=True)
    permanent_address = Column(String, nullable=True)
    city = Column(String, nullable=True)
    state = Column(String, nullable=True)
    country = Column(String, nullable=True)
    pincode = Column(String, nullable=True)

    user = relationship("User", back_populates="admin_address", foreign_keys=[user_id])


class AdminEmploymentDetails(BaseModel):
    __tablename__ = "admin_employment_details"

    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)

    designation = Column(String, nullable=True)
    department = Column(String, nullable=True)
    employment_type = Column(String, nullable=True)
    date_of_joining = Column(Date, nullable=True)
    work_location = Column(String, nullable=True)
    status = Column(String, nullable=True)
    stack = Column(JSONB, nullable=True)

    user = relationship("User", back_populates="admin_employment_details", foreign_keys=[user_id])


class AdminSkill(BaseModel):
    __tablename__ = "admin_skills"

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)

    user = relationship("User", back_populates="admin_skills", foreign_keys=[user_id])


class AdminExperience(BaseModel):
    __tablename__ = "admin_experiences"

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    company_name = Column(String, nullable=True)
    designation = Column(String, nullable=True)
    start_date = Column(Date, nullable=True)
    end_date = Column(Date, nullable=True)
    description = Column(Text, nullable=True)

    user = relationship("User", back_populates="admin_experience", foreign_keys=[user_id])


class AdminProject(BaseModel):
    __tablename__ = "admin_projects"

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    project_name = Column(String, nullable=True)
    role = Column(String, nullable=True)
    technologies = Column(JSONB, nullable=True)
    description = Column(Text, nullable=True)

    user = relationship("User", back_populates="admin_projects", foreign_keys=[user_id])


class AdminAsset(BaseModel):
    __tablename__ = "admin_assets"

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    asset_id = Column(String, nullable=True)
    asset_name = Column(String, nullable=True)
    asset_type = Column(String, nullable=True)
    assigned_date = Column(Date, nullable=True)
    status = Column(String, nullable=True)

    user = relationship("User", back_populates="admin_assets", foreign_keys=[user_id])


class AdminEmergencyContact(BaseModel):
    __tablename__ = "admin_emergency_contacts"

    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)

    name = Column(String, nullable=True)
    relationship_name = Column(String, nullable=True)
    phone = Column(String, nullable=True)

    user = relationship("User", back_populates="admin_emergency_contact", foreign_keys=[user_id])


class AdminEducation(BaseModel):
    __tablename__ = "admin_educations"

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    degree = Column(String, nullable=True)
    institution = Column(String, nullable=True)
    year_of_passing = Column(Integer, nullable=True)
    percentage = Column(Float, nullable=True)

    user = relationship("User", back_populates="admin_education", foreign_keys=[user_id])
