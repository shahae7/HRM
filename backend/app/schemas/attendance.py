from datetime import date, datetime
from app.schemas.base import BaseSchema


class AttendanceLocation(BaseSchema):
    latitude: float | None = None
    longitude: float | None = None
    address_line1: str | None = None
    address_line2: str | None = None


class AttendanceCheckInRequest(BaseSchema):
    location: AttendanceLocation | None = None


class AttendanceCheckOutRequest(BaseSchema):
    location: AttendanceLocation | None = None


class AttendanceMinHoursUpdate(BaseSchema):
    min_required_hours: float


class AttendanceMinHoursResponse(BaseSchema):
    min_required_hours: float

class AttendanceLogResponse(BaseSchema):
    id: int
    attendance_id: int
    check_in: datetime
    check_out: datetime | None
    worked_hours: float | None
    check_in_latitude: float | None
    check_in_longitude: float | None
    check_in_address_line1: str | None = None
    check_in_address_line2: str | None = None
    check_out_latitude: float | None
    check_out_longitude: float | None
    check_out_address_line1: str | None = None
    check_out_address_line2: str | None = None

class AttendanceLogListItem(BaseSchema):
    id: int
    attendance_id: int
    attendance_date: date
    employee_id: int
    employee_name: str | None = None
    employee_email: str | None = None
    check_in: datetime
    check_out: datetime | None
    worked_hours: float | None
    check_in_latitude: float | None
    check_in_longitude: float | None
    check_in_address_line1: str | None = None
    check_in_address_line2: str | None = None
    check_out_latitude: float | None
    check_out_longitude: float | None
    check_out_address_line1: str | None = None
    check_out_address_line2: str | None = None


class AttendanceLogListResponse(BaseSchema):
    total: int
    total_count: int
    limit: int
    offset: int
    data: list[AttendanceLogListItem]


class AttendanceResponse(BaseSchema):
    id: int
    employee_id: int
    employee_name: str | None = None
    employee_email: str | None = None
    date: date
    leave_type: str | None = None
    leave_description: str | None = None
    wfh_description: str | None = None
    check_in: datetime | None
    check_out: datetime | None
    worked_hours: float | None
    worked_minutes: int | None = None
    worked_time: str | None = None
    min_required_hours: float | None = None
    work_percentage: float | None = None
    logs: list[AttendanceLogResponse] | None = None

class AttendanceListResponse(BaseSchema):
    total: int
    total_count: int
    limit: int
    offset: int
    data: list[AttendanceResponse]


class AttendanceDailyItem(BaseSchema):
    employee_id: int
    employee_name: str
    employee_email: str
    date: date
    status: str
    leave_type: str | None = None
    leave_description: str | None = None
    wfh_description: str | None = None
    check_in: datetime | None
    check_out: datetime | None
    check_in_latitude: float | None
    check_in_longitude: float | None
    check_in_address_line1: str | None
    check_in_address_line2: str | None
    check_out_latitude: float | None
    check_out_longitude: float | None
    check_out_address_line1: str | None
    check_out_address_line2: str | None
    worked_hours: float | None
    worked_minutes: int | None
    worked_time: str | None
    min_required_hours: float | None
    work_percentage: float | None
    logs: list[AttendanceLogResponse] | None = None


class AttendanceDailyResponse(BaseSchema):
    date: date
    total_employees: int
    data: list[AttendanceDailyItem]
