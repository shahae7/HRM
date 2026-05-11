from datetime import date
from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.models.leave import Leave
from app.models.employee import Employee
from app.models.wfh_request import WfhRequest
from app.utils.pagination import paginate
from sqlalchemy import or_

ALLOWED_STATUSES = {"PENDING", "APPROVED", "REJECTED"}
ALLOWED_LEAVE_TYPES = {"CASUAL", "SICK"}


def _get_employee_for_user(db: Session, user):

    employee = db.query(Employee).filter(
        Employee.user_id == user.id,
        Employee.deleted == 0
    ).first()

    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    return employee


def apply_leave(db: Session, user, start_date: date, end_date: date, leave_type: str):

    if start_date > end_date:
        raise HTTPException(status_code=400, detail="Invalid date range")

    normalized_type = (leave_type or "").strip().upper()
    if normalized_type in {"CASUAL LEAVE", "CASUAL"}:
        normalized_type = "CASUAL"
    elif normalized_type in {"SICK LEAVE", "SICK"}:
        normalized_type = "SICK"

    if normalized_type not in ALLOWED_LEAVE_TYPES:
        raise HTTPException(status_code=400, detail="Invalid leave type")

    employee = _get_employee_for_user(db, user)

    overlap = db.query(Leave).filter(
        Leave.employee_id == employee.id,
        Leave.deleted == 0,
        Leave.status.in_(["PENDING", "APPROVED"]),
        Leave.start_date <= end_date,
        Leave.end_date >= start_date
    ).first()

    if overlap:
        raise HTTPException(status_code=400, detail="Overlapping leave request")

    wfh_overlap = db.query(WfhRequest).filter(
        WfhRequest.employee_id == employee.id,
        WfhRequest.deleted == 0,
        WfhRequest.status.in_(["PENDING", "APPROVED"]),
        WfhRequest.start_date <= end_date,
        WfhRequest.end_date >= start_date
    ).first()

    if wfh_overlap:
        raise HTTPException(status_code=400, detail="Overlapping WFH request")

    leave = Leave(
        employee_id=employee.id,
        start_date=start_date,
        end_date=end_date,
        leave_type=normalized_type,
        status="PENDING",
        created_by=user.id
    )

    db.add(leave)
    db.commit()
    db.refresh(leave)

    return leave


def update_leave_status(db: Session, leave_id: int, status: str, admin_id: int):

    normalized_status = (status or "").strip().upper()
    if normalized_status not in ALLOWED_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid status")

    leave = db.query(Leave).filter(
        Leave.id == leave_id,
        Leave.deleted == 0
    ).first()

    if not leave:
        raise HTTPException(status_code=404, detail="Leave not found")

    leave.status = normalized_status
    leave.updated_by = admin_id

    db.commit()
    db.refresh(leave)

    return leave


def get_leaves(
    db: Session,
    employee_id: int | None = None,
    status: str | None = None,
    leave_type: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    search: str | None = None,
    limit: int = 50,
    offset: int = 0
):

    query = db.query(Leave).filter(
        Leave.deleted == 0
    )

    if employee_id:
        query = query.filter(Leave.employee_id == employee_id)

    if status:
        normalized_status = (status or "").strip().upper()
        query = query.filter(Leave.status == normalized_status)

    if leave_type:
        normalized_type = (leave_type or "").strip().upper()
        if normalized_type in {"CASUAL LEAVE", "CASUAL"}:
            normalized_type = "CASUAL"
        elif normalized_type in {"SICK LEAVE", "SICK"}:
            normalized_type = "SICK"
        query = query.filter(Leave.leave_type == normalized_type)

    if start_date and end_date:
        query = query.filter(Leave.start_date <= end_date, Leave.end_date >= start_date)

    if search:
        query = query.join(Employee, Leave.employee_id == Employee.id).filter(
            or_(
                Employee.name.ilike(f"%{search}%"),
                Employee.email.ilike(f"%{search}%")
            )
        )

    page = paginate(query.order_by(Leave.created_at.desc()), limit, offset)

    return {
        "total": page["total"],
        "total_count": page["total_count"],
        "limit": page["limit"],
        "offset": page["offset"],
        "data": page["data"]
    }


def get_my_leaves(
    db: Session,
    user,
    status: str | None = None,
    leave_type: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    limit: int = 10,
    offset: int = 0
):

    employee = _get_employee_for_user(db, user)

    return get_leaves(
        db,
        employee.id,
        status=status,
        leave_type=leave_type,
        start_date=start_date,
        end_date=end_date,
        search=None,
        limit=limit,
        offset=offset
    )
