from sqlalchemy.orm import Session, selectinload
from app.models.stack import Stack
from app.models.employee import Employee
from app.utils.pagination import apply_search, paginate
from sqlalchemy import func
from fastapi import HTTPException


def _safe(obj, field: str, default=None):
    return getattr(obj, field, default) if obj else default


def create_stack(db: Session, name: str, user_id: int):

    stack = Stack(
        name=name,
        created_by=user_id
    )

    db.add(stack)
    db.commit()
    db.refresh(stack)

    return stack


def get_stacks(db: Session, search, limit, offset):

    count_subq = db.query(
        Employee.stack_id,
        func.count(Employee.id).label("member_count")
    ).filter(
        Employee.deleted == 0
    ).group_by(
        Employee.stack_id
    ).subquery()

    query = db.query(
        Stack,
        func.coalesce(count_subq.c.member_count, 0).label("member_count")
    ).outerjoin(
        count_subq,
        Stack.id == count_subq.c.stack_id
    ).filter(
        Stack.deleted == 0
    )

    query = apply_search(
        query,
        Stack,
        search,
        ["name"]
    )

    page = paginate(query.order_by(Stack.created_at.desc()), limit, offset)

    data = [
        {
            "id": stack.id,
            "name": stack.name,
            "created_by": stack.created_by,
            "updated_by": stack.updated_by,
            "member_count": member_count
        }
        for stack, member_count in page["data"]
    ]

    return {
        "total": page["total"],
        "total_count": page["total_count"],
        "limit": page["limit"],
        "offset": page["offset"],
        "data": data
    }


def get_stack_by_id(db: Session, stack_id: int):

    stack = db.query(Stack).options(
        selectinload(Stack.employees).joinedload(Employee.department)
    ).filter(
        Stack.id == stack_id,
        Stack.deleted == 0
    ).first()

    if not stack:
        raise HTTPException(status_code=404, detail="Stack not found")

    members = [
        {
            "id": e.id,
            "name": e.name,
            "designation": e.designation,
            "department": _safe(e.department, "name")
        }
        for e in (stack.employees or [])
        if e.deleted == 0
    ]

    return {
        "id": stack.id,
        "name": stack.name,
        "created_by": stack.created_by,
        "updated_by": stack.updated_by,
        "member_count": len(members),
        "members": members
    }


def update_stack(db: Session, stack_id: int, name: str, user_id: int):

    stack = db.query(Stack).filter(
        Stack.id == stack_id,
        Stack.deleted == 0
    ).first()

    if not stack:
        return None

    stack.name = name
    stack.updated_by = user_id

    db.commit()
    db.refresh(stack)

    return stack


def delete_stack(db: Session, stack_id: int, user_id: int):

    stack = db.query(Stack).filter(
        Stack.id == stack_id,
        Stack.deleted == 0
    ).first()

    if not stack:
        return None

    stack.deleted = 1
    stack.updated_by = user_id

    db.commit()

    return stack
