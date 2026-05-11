from datetime import date
from app.schemas.base import BaseSchema


class HolidayCreate(BaseSchema):
    date: date
    title: str


class HolidayResponse(BaseSchema):
    id: int
    date: date
    title: str

class HolidayListResponse(BaseSchema):
    total: int
    total_count: int
    limit: int
    offset: int
    data: list[HolidayResponse]
