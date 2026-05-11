from sqlalchemy import Column, Integer, Date, String, ForeignKey
from sqlalchemy.orm import relationship
from app.database.base_model import BaseModel


class WfhRequest(BaseModel):

    __tablename__ = "wfh_requests"

    employee_id = Column(Integer, ForeignKey("employees.id"))

    start_date = Column(Date, nullable=False)

    end_date = Column(Date, nullable=False)

    description = Column(String, nullable=True)

    status = Column(String, default="PENDING")

    employee = relationship("Employee", back_populates="wfh_requests")
