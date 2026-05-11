from sqlalchemy import Column, Integer, DateTime, Float, ForeignKey, String
from sqlalchemy.orm import relationship
from app.database.base_model import BaseModel


class AttendanceLog(BaseModel):

    __tablename__ = "attendance_logs"

    attendance_id = Column(Integer, ForeignKey("attendance.id"), nullable=False)

    check_in = Column(DateTime, nullable=False)
    check_out = Column(DateTime, nullable=True)

    worked_hours = Column(Float, nullable=True)

    check_in_latitude = Column(Float, nullable=True)
    check_in_longitude = Column(Float, nullable=True)
    check_in_address_line1 = Column(String, nullable=True)
    check_in_address_line2 = Column(String, nullable=True)
    check_in_location = Column(String, nullable=True)

    check_out_latitude = Column(Float, nullable=True)
    check_out_longitude = Column(Float, nullable=True)
    check_out_address_line1 = Column(String, nullable=True)
    check_out_address_line2 = Column(String, nullable=True)
    check_out_location = Column(String, nullable=True)

    notified = Column(Integer, default=0)
    notified_at = Column(DateTime, nullable=True)

    attendance = relationship("Attendance", back_populates="logs")
