from datetime import date
from app.schemas.base import BaseSchema


class LeaveCreate(BaseSchema):
    start_date: date
    end_date: date
    leave_type: str = "CASUAL"


class LeaveStatusUpdate(BaseSchema):
    status: str


class LeaveResponse(BaseSchema):
    id: int
    employee_id: int
    start_date: date
    end_date: date
    leave_type: str
    leave_type_description: str | None = None
    status: str

class LeaveListResponse(BaseSchema):
    total: int
    total_count: int
    limit: int
    offset: int
    data: list[LeaveResponse]
