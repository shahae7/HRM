from datetime import date, datetime
from app.schemas.base import BaseSchema


class WorkedDuration(BaseSchema):
    hours: int
    minutes: int


class CalendarDay(BaseSchema):
    date: date
    status: str
    leave_type: str | None = None
    leave_description: str | None = None
    wfh_description: str | None = None
    check_in: datetime | None = None
    check_out: datetime | None = None
    worked_hours: float | None = None
    worked_duration: WorkedDuration | None = None
    work_percentage: float | None = None
    min_required_hours: float | None = None


class CalendarResponse(BaseSchema):
    data: list[CalendarDay]
