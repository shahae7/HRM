from sqlalchemy.orm import Session, selectinload, joinedload
from app.models.department import Department
from app.utils.pagination import apply_search, paginate
from app.models.employee import Employee
from sqlalchemy import func
from fastapi import HTTPException


def _safe(obj, field: str, default=None):
    return getattr(obj, field, default) if obj else default


def create_department(db: Session, name: str, user_id: int):

    dept = Department(
        name=name,
        created_by=user_id
    )

    db.add(dept)
    db.commit()
    db.refresh(dept)

    return dept


def get_departments(db: Session, search, limit, offset):

    count_subq = db.query(
        Employee.department_id,
        func.count(Employee.id).label("member_count")
    ).filter(
        Employee.deleted == 0
    ).group_by(
        Employee.department_id
    ).subquery()

    query = db.query(
        Department,
        func.coalesce(count_subq.c.member_count, 0).label("member_count")
    ).outerjoin(
        count_subq,
        Department.id == count_subq.c.department_id
    ).filter(
        Department.deleted == 0
    )

    query = apply_search(
        query,
        Department,
        search,
        ["name"]
    )

    page = paginate(query.order_by(Department.created_at.desc()), limit, offset)

    data = [
        {
            "id": dept.id,
            "name": dept.name,
            "created_by": dept.created_by,
            "updated_by": dept.updated_by,
            "member_count": member_count
        }
        for dept, member_count in page["data"]
    ]

    return {
        "total": page["total"],
        "total_count": page["total_count"],
        "limit": page["limit"],
        "offset": page["offset"],
        "data": data
    }


def get_department_by_id(db: Session, dept_id: int):

    dept = db.query(Department).options(
        selectinload(Department.employees).joinedload(Employee.stack)
    ).filter(
        Department.id == dept_id,
        Department.deleted == 0
    ).first()

    if not dept:
           raise HTTPException(status_code=404, detail="Department not found")

    members = [
        {
            "id": e.id,
            "name": e.name,
            "designation": e.designation,
            "stack": _safe(e.stack, "name")
        }
        for e in (dept.employees or [])
        if e.deleted == 0
    ]

    return {
        "id": dept.id,
        "name": dept.name,
        "created_by": dept.created_by,
        "updated_by": dept.updated_by,
        "member_count": len(members),
        "members": members
    }


def update_department(db: Session, dept_id, name, user_id):

    dept = db.query(Department).filter(
    Department.id == dept_id,
    Department.deleted == 0
    ).first()

    if not dept:
        return None

    dept.name = name
    dept.updated_by = user_id

    db.commit()
    db.refresh(dept)

    return dept


def delete_department(db: Session, dept_id, user_id):

    dept = db.query(Department).filter(
        Department.id == dept_id,
        Department.deleted == 0
    ).first()

    if not dept:
        return None

    dept.deleted = 1
    dept.updated_by = user_id

    db.commit()

    return dept
