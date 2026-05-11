from datetime import date
from pydantic import Field

from app.schemas.base import BaseSchema


class DashboardCheckInCount(BaseSchema):
    employee_id: int
    employee_name: str | None = None
    employee_email: str | None = None
    check_in_count: int = Field(ge=0)


class DashboardSummaryResponse(BaseSchema):
    date: date
    total_employees: int = Field(ge=0)
    wfh_today: int = Field(ge=0)
    leave_today: int = Field(ge=0)
    check_ins: list[DashboardCheckInCount]
