from datetime import date
from sqlalchemy.orm import Session
from sqlalchemy import or_
from fastapi import HTTPException

from app.models.wfh_request import WfhRequest
from app.models.leave import Leave
from app.models.employee import Employee
from app.utils.pagination import paginate

ALLOWED_STATUSES = {"PENDING", "APPROVED", "REJECTED"}


def _get_employee_for_user(db: Session, user):
    employee = db.query(Employee).filter(
        Employee.user_id == user.id,
        Employee.deleted == 0
    ).first()

    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    return employee


def apply_wfh(db: Session, user, start_date: date, end_date: date, description: str | None):
    if start_date > end_date:
        raise HTTPException(status_code=400, detail="Invalid date range")

    employee = _get_employee_for_user(db, user)

    overlap = db.query(WfhRequest).filter(
        WfhRequest.employee_id == employee.id,
        WfhRequest.deleted == 0,
        WfhRequest.status.in_(["PENDING", "APPROVED"]),
        WfhRequest.start_date <= end_date,
        WfhRequest.end_date >= start_date
    ).first()

    if overlap:
        raise HTTPException(status_code=400, detail="Overlapping WFH request")

    leave_overlap = db.query(Leave).filter(
        Leave.employee_id == employee.id,
        Leave.deleted == 0,
        Leave.status.in_(["PENDING", "APPROVED"]),
        Leave.start_date <= end_date,
        Leave.end_date >= start_date
    ).first()

    if leave_overlap:
        raise HTTPException(status_code=400, detail="Overlapping leave request")

    wfh = WfhRequest(
        employee_id=employee.id,
        start_date=start_date,
        end_date=end_date,
        description=description,
        status="PENDING",
        created_by=user.id
    )

    db.add(wfh)
    db.commit()
    db.refresh(wfh)

    return wfh


def update_wfh_status(db: Session, request_id: int, status: str, admin_id: int):
    normalized_status = (status or "").strip().upper()
    if normalized_status not in ALLOWED_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid status")

    wfh = db.query(WfhRequest).filter(
        WfhRequest.id == request_id,
        WfhRequest.deleted == 0
    ).first()

    if not wfh:
        raise HTTPException(status_code=404, detail="WFH request not found")

    wfh.status = normalized_status
    wfh.updated_by = admin_id

    db.commit()
    db.refresh(wfh)

    return wfh


def get_wfh_requests(
    db: Session,
    employee_id: int | None = None,
    status: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    search: str | None = None,
    limit: int = 50,
    offset: int = 0
):
    query = db.query(WfhRequest).filter(
        WfhRequest.deleted == 0
    )

    if employee_id:
        query = query.filter(WfhRequest.employee_id == employee_id)

    if status:
        normalized_status = (status or "").strip().upper()
        query = query.filter(WfhRequest.status == normalized_status)

    if start_date and end_date:
        query = query.filter(WfhRequest.start_date <= end_date, WfhRequest.end_date >= start_date)

    if search:
        query = query.join(Employee, WfhRequest.employee_id == Employee.id).filter(
            or_(
                Employee.name.ilike(f"%{search}%"),
                Employee.email.ilike(f"%{search}%")
            )
        )

    page = paginate(query.order_by(WfhRequest.created_at.desc()), limit, offset)

    return {
        "total": page["total"],
        "total_count": page["total_count"],
        "limit": page["limit"],
        "offset": page["offset"],
        "data": page["data"]
    }


def get_my_wfh_requests(
    db: Session,
    user,
    status: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    limit: int = 10,
    offset: int = 0
):
    employee = _get_employee_for_user(db, user)

    return get_wfh_requests(
        db,
        employee_id=employee.id,
        status=status,
        start_date=start_date,
        end_date=end_date,
        search=None,
        limit=limit,
        offset=offset
    )
