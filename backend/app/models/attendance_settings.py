from sqlalchemy import Column, Float
from app.database.base_model import BaseModel


class AttendanceSettings(BaseModel):

    __tablename__ = "attendance_settings"

    min_required_hours = Column(Float, nullable=False, default=9.0)
