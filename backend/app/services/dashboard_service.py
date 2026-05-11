from datetime import datetime, date, timezone, timedelta
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.employee import Employee
from app.models.wfh_request import WfhRequest
from app.models.leave import Leave
from app.models.attendance import Attendance
from app.models.attendance_log import AttendanceLog

try:
    IST_TZ = ZoneInfo("Asia/Kolkata")
except ZoneInfoNotFoundError:
    IST_TZ = timezone(timedelta(hours=5, minutes=30))


def _today_ist() -> date:
    return datetime.now(IST_TZ).replace(tzinfo=None).date()


def get_dashboard_summary(db: Session, target_date: date | None = None):
    target_date = target_date or _today_ist()

    total_employees = db.query(func.count(Employee.id)).filter(
        Employee.deleted == 0
    ).scalar() or 0

    wfh_today = db.query(func.count(WfhRequest.id)).filter(
        WfhRequest.deleted == 0,
        WfhRequest.status == "APPROVED",
        WfhRequest.start_date <= target_date,
        WfhRequest.end_date >= target_date
    ).scalar() or 0

    leave_today = db.query(func.count(Leave.id)).filter(
        Leave.deleted == 0,
        Leave.status == "APPROVED",
        Leave.start_date <= target_date,
        Leave.end_date >= target_date
    ).scalar() or 0

    attendance_counts = db.query(
        Attendance.employee_id,
        func.count(AttendanceLog.id).label("check_in_count")
    ).join(
        AttendanceLog, AttendanceLog.attendance_id == Attendance.id
    ).filter(
        Attendance.date == target_date,
        Attendance.deleted == 0,
        AttendanceLog.deleted == 0
    ).group_by(Attendance.employee_id).all()

    check_in_by_employee = {
        employee_id: count
        for employee_id, count in attendance_counts
    }

    employees = db.query(Employee).filter(
        Employee.deleted == 0
    ).order_by(Employee.id.asc()).all()

    check_ins = [
        {
            "employee_id": emp.id,
            "employee_name": emp.name,
            "employee_email": emp.email,
            "check_in_count": int(check_in_by_employee.get(emp.id, 0))
        }
        for emp in employees
    ]

    return {
        "date": target_date,
        "total_employees": int(total_employees),
        "wfh_today": int(wfh_today),
        "leave_today": int(leave_today),
        "check_ins": check_ins
    }
