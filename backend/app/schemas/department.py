from app.schemas.base import BaseSchema


class DepartmentCreate(BaseSchema):
    name: str


class DepartmentUpdate(BaseSchema):
    name: str


class DepartmentBasicResponse(BaseSchema):
    id: int
    name: str
    created_by: int
    updated_by: int | None

class DepartmentMember(BaseSchema):
    id: int
    name: str
    designation: str
    stack: str

class DepartmentResponse(BaseSchema):

    id: int
    name: str
    created_by: int
    updated_by: int | None
    member_count: int
    members: list[DepartmentMember]

class DepartmentListItem(BaseSchema):
    id: int
    name: str
    created_by: int
    updated_by: int | None
    member_count: int


class DepartmentListResponse(BaseSchema):
    total: int
    total_count: int
    limit: int
    offset: int
    data: list[DepartmentListItem]


class DepartmentDetailResponse(BaseSchema):
    id: int
    name: str
    created_by: int
    updated_by: int | None
    member_count: int
    members: list[DepartmentMember]
