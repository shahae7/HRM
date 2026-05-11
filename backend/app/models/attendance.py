from sqlalchemy import Column, Integer, Date, DateTime, Float, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from app.database.base_model import BaseModel


class Attendance(BaseModel):

    __tablename__ = "attendance"

    employee_id = Column(Integer, ForeignKey("employees.id"))

    date = Column(Date, nullable=False)

    check_in = Column(DateTime, nullable=True)

    check_out = Column(DateTime, nullable=True)

    worked_hours = Column(Float, nullable=True)

    employee = relationship("Employee", back_populates="attendances")
    logs = relationship("AttendanceLog", back_populates="attendance")

    __table_args__ = (
        UniqueConstraint("employee_id", "date", name="uq_attendance_employee_date"),
    )
