from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from app.database.base_model import BaseModel


class Department(BaseModel):

    __tablename__ = "departments"

    id = Column(Integer, primary_key=True)

    name = Column(String)

    created_by = Column(Integer, ForeignKey("users.id"))

    updated_by = Column(Integer, ForeignKey("users.id"), nullable=True)

    employees = relationship("Employee", back_populates="department")
