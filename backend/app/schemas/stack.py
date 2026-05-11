from app.schemas.base import BaseSchema


class StackCreate(BaseSchema):

    name: str


class StackResponse(BaseSchema):

    id: int
    name: str
    created_by: int

class StackUpdate(BaseSchema):
    name: str        


class StackBasicResponse(BaseSchema):
    id: int
    name: str
    created_by: int
    updated_by: int | None


class StackListItem(BaseSchema):
    id: int
    name: str
    created_by: int
    updated_by: int | None
    member_count: int


class StackListResponse(BaseSchema):
    total: int
    total_count: int
    limit: int
    offset: int
    data: list[StackListItem]


class StackMember(BaseSchema):
    id: int
    name: str
    designation: str
    department: str


class StackDetailResponse(BaseSchema):
    id: int
    name: str
    created_by: int
    updated_by: int | None
    member_count: int
    members: list[StackMember]
