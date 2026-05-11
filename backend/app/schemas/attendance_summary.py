from app.schemas.base import BaseSchema
from datetime import date


class AttendanceSummaryCreate(BaseSchema):
    date: date
    present_count: int
    absent_count: int
    wfh_count: int


class AttendanceSummaryUpdate(BaseSchema):
    present_count: int
    absent_count: int
    wfh_count: int


class AttendanceSummaryResponse(BaseSchema):
    id: int
    date: date
    present_count: int
    absent_count: int
    wfh_count: int
    created_by: int
    updated_by: int | None

class AttendanceSummaryListResponse(BaseSchema):
    total: int
    total_count: int
    limit: int
    offset: int
    data: list[AttendanceSummaryResponse]
