from datetime import date
from app.schemas.base import BaseSchema


class WfhCreate(BaseSchema):
    start_date: date
    end_date: date
    description: str | None = None


class WfhStatusUpdate(BaseSchema):
    status: str


class WfhResponse(BaseSchema):
    id: int
    employee_id: int
    start_date: date
    end_date: date
    description: str | None = None
    status: str


class WfhListResponse(BaseSchema):
    total: int
    total_count: int
    limit: int
    offset: int
    data: list[WfhResponse]
