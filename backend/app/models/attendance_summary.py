from sqlalchemy import Column, Integer, Date, UniqueConstraint
from app.database.base_model import BaseModel


class AttendanceSummary(BaseModel):

    __tablename__ = "attendance_summary"

    date = Column(Date, nullable=False)

    present_count = Column(Integer, default=0)

    absent_count = Column(Integer, default=0)

    wfh_count = Column(Integer, default=0)

    __table_args__ = (
        UniqueConstraint("date", name="uq_attendance_summary_date"),
    )
