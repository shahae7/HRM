from sqlalchemy import Column, Integer, String, Enum
from sqlalchemy.orm import relationship
from app.database.base_model import BaseModel
import enum


class Role(str, enum.Enum):
    ADMIN = "ADMIN"
    EMPLOYEE = "EMPLOYEE"


class User(BaseModel):

    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    first_name = Column(String)

    last_name = Column(String)

    email = Column(String, unique=True)

    password = Column(String)

    role = Column(Enum(Role))

    admin_profile = relationship(
        "AdminProfile",
        uselist=False,
        back_populates="user",
        foreign_keys="AdminProfile.user_id"
    )
    admin_address = relationship(
        "AdminAddress",
        uselist=False,
        back_populates="user",
        foreign_keys="AdminAddress.user_id"
    )
    admin_employment_details = relationship(
        "AdminEmploymentDetails",
        uselist=False,
        back_populates="user",
        foreign_keys="AdminEmploymentDetails.user_id"
    )
    admin_skills = relationship(
        "AdminSkill",
        back_populates="user",
        foreign_keys="AdminSkill.user_id"
    )
    admin_experience = relationship(
        "AdminExperience",
        back_populates="user",
        foreign_keys="AdminExperience.user_id"
    )
    admin_projects = relationship(
        "AdminProject",
        back_populates="user",
        foreign_keys="AdminProject.user_id"
    )
    admin_assets = relationship(
        "AdminAsset",
        back_populates="user",
        foreign_keys="AdminAsset.user_id"
    )
    admin_emergency_contact = relationship(
        "AdminEmergencyContact",
        uselist=False,
        back_populates="user",
        foreign_keys="AdminEmergencyContact.user_id"
    )
    admin_education = relationship(
        "AdminEducation",
        back_populates="user",
        foreign_keys="AdminEducation.user_id"
    )
