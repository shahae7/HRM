from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from app.database.base_model import BaseModel


class Employee(BaseModel):

    __tablename__ = "employees"

    id = Column(Integer, primary_key=True)

    name = Column(String)

    first_name = Column(String)

    last_name = Column(String)

    email = Column(String, unique=True)

    designation = Column(String)

    department_id = Column(Integer, ForeignKey("departments.id"))

    stack_id = Column(Integer, ForeignKey("stacks.id"))

    user_id = Column(Integer, ForeignKey("users.id"))

    created_by = Column(Integer, ForeignKey("users.id"))

    updated_by = Column(Integer, ForeignKey("users.id"), nullable=True)

    department = relationship("Department", foreign_keys=[department_id], back_populates="employees")
    stack = relationship("Stack", foreign_keys=[stack_id], back_populates="employees")
    user = relationship("User", foreign_keys=[user_id])

    profile = relationship("EmployeeProfile", uselist=False, back_populates="employee")
    address = relationship("EmployeeAddress", uselist=False, back_populates="employee")
    employment_details = relationship("EmployeeEmploymentDetails", uselist=False, back_populates="employee")
    skills = relationship("EmployeeSkill", back_populates="employee")
    experience = relationship("EmployeeExperience", back_populates="employee")
    projects = relationship("EmployeeProject", back_populates="employee")
    assets = relationship("EmployeeAsset", back_populates="employee")
    emergency_contact = relationship("EmployeeEmergencyContact", uselist=False, back_populates="employee")
    education = relationship("EmployeeEducation", back_populates="employee")
    attendances = relationship("Attendance", back_populates="employee")
    leaves = relationship("Leave", back_populates="employee")
    wfh_requests = relationship("WfhRequest", back_populates="employee")
