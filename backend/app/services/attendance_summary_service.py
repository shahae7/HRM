from sqlalchemy.orm import Session
from fastapi import HTTPException
from datetime import date

from app.models.attendance_summary import AttendanceSummary
from app.models.employee import Employee
from app.utils.pagination import paginate


def _validate_counts(db: Session, present_count: int, absent_count: int, wfh_count: int):

    if present_count < 0 or absent_count < 0 or wfh_count < 0:
        raise HTTPException(status_code=400, detail="Counts cannot be negative")

    total_employees = db.query(Employee).filter(Employee.deleted == 0).count()

    if present_count + absent_count + wfh_count > total_employees:
        raise HTTPException(status_code=400, detail="Counts exceed total employees")


def create_summary(db: Session, data, admin_id: int):

    existing = db.query(AttendanceSummary).filter(
        AttendanceSummary.date == data.date,
        AttendanceSummary.deleted == 0
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="Summary already exists for this date")

    _validate_counts(db, data.present_count, data.absent_count, data.wfh_count)

    summary = AttendanceSummary(
        date=data.date,
        present_count=data.present_count,
        absent_count=data.absent_count,
        wfh_count=data.wfh_count,
        created_by=admin_id
    )

    db.add(summary)
    db.commit()
    db.refresh(summary)

    return summary


def update_summary(db: Session, summary_id: int, data, admin_id: int):

    summary = db.query(AttendanceSummary).filter(
        AttendanceSummary.id == summary_id,
        AttendanceSummary.deleted == 0
    ).first()

    if not summary:
        raise HTTPException(status_code=404, detail="Summary not found")

    _validate_counts(db, data.present_count, data.absent_count, data.wfh_count)

    summary.present_count = data.present_count
    summary.absent_count = data.absent_count
    summary.wfh_count = data.wfh_count
    summary.updated_by = admin_id

    db.commit()
    db.refresh(summary)

    return summary


def get_summaries(db: Session, month: int | None, year: int | None, limit: int = 50, offset: int = 0):

    query = db.query(AttendanceSummary).filter(
        AttendanceSummary.deleted == 0
    )

    if month and year:
        start_date = date(year, month, 1)
        if month == 12:
            end_date = date(year + 1, 1, 1)
        else:
            end_date = date(year, month + 1, 1)

        query = query.filter(
            AttendanceSummary.date >= start_date,
            AttendanceSummary.date < end_date
        )

    page = paginate(query.order_by(AttendanceSummary.date.desc()), limit, offset)

    return {
        "total": page["total"],
        "total_count": page["total_count"],
        "limit": page["limit"],
        "offset": page["offset"],
        "data": page["data"]
    }


def delete_summary(db: Session, summary_id: int, admin_id: int):

    summary = db.query(AttendanceSummary).filter(
        AttendanceSummary.id == summary_id,
        AttendanceSummary.deleted == 0
    ).first()

    if not summary:
        raise HTTPException(status_code=404, detail="Summary not found")

    summary.deleted = 1
    summary.updated_by = admin_id

    db.commit()

    return {"message": "Summary deleted"}
