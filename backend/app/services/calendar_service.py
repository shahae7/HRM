import calendar as cal
from datetime import date, datetime, timezone, timedelta
from sqlalchemy.orm import Session
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from app.models.attendance import Attendance
from app.models.attendance_log import AttendanceLog
from app.models.leave import Leave
from app.models.wfh_request import WfhRequest
from app.models.holiday import Holiday
from app.services import attendance_service

try:
    IST_TZ = ZoneInfo("Asia/Kolkata")
except ZoneInfoNotFoundError:
    # Fallback to fixed IST offset if tzdata is not available
    IST_TZ = timezone(timedelta(hours=5, minutes=30))


def _safe(obj, field: str, default=None):
    return getattr(obj, field, default) if obj else default


def _worked_from_logs(logs: list[AttendanceLog], now_local: datetime):
    if not logs:
        return None, None

    total_seconds = 0.0
    for log in logs:
        if log.check_in and log.check_out:
            total_seconds += (log.check_out - log.check_in).total_seconds()
        elif log.check_in and not log.check_out:
            delta = (now_local - log.check_in).total_seconds()
            if delta > 0:
                total_seconds += delta
        elif log.worked_hours is not None:
            total_seconds += log.worked_hours * 3600

    if total_seconds <= 0:
        return None, None

    worked_minutes = int(round(total_seconds / 60))
    worked_hours = round(total_seconds / 3600, 2)
    return worked_hours, worked_minutes


def _leave_description(leave_type: str | None) -> str | None:
    descriptions = {
        "CASUAL": "Casual leave",
        "SICK": "Sick leave"
    }
    if not leave_type:
        return None
    return descriptions.get(leave_type, "Leave")


def get_calendar(db: Session, employee_id: int, month: int, year: int):

    first_day = date(year, month, 1)
    last_day = date(year, month, cal.monthrange(year, month)[1])
    now_local = datetime.now(IST_TZ).replace(tzinfo=None)

    holidays = db.query(Holiday).filter(
        Holiday.deleted == 0,
        Holiday.date.between(first_day, last_day)
    ).all()

    holiday_dates = {h.date for h in holidays}

    leaves = db.query(Leave).filter(
        Leave.employee_id == employee_id,
        Leave.deleted == 0,
        Leave.status == "APPROVED",
        Leave.start_date <= last_day,
        Leave.end_date >= first_day
    ).all()

    leave_dates = {}
    for leave in leaves:
        start = max(leave.start_date, first_day)
        end = min(leave.end_date, last_day)
        current = start
        while current <= end:
            leave_dates[current] = leave.leave_type or "CASUAL"
            current = date.fromordinal(current.toordinal() + 1)

    wfh_requests = db.query(WfhRequest).filter(
        WfhRequest.employee_id == employee_id,
        WfhRequest.deleted == 0,
        WfhRequest.status == "APPROVED",
        WfhRequest.start_date <= last_day,
        WfhRequest.end_date >= first_day
    ).all()

    wfh_dates = {}
    for wfh in wfh_requests:
        start = max(wfh.start_date, first_day)
        end = min(wfh.end_date, last_day)
        current = start
        while current <= end:
            wfh_dates[current] = wfh.description
            current = date.fromordinal(current.toordinal() + 1)

    attendance_records = db.query(Attendance).filter(
        Attendance.employee_id == employee_id,
        Attendance.deleted == 0,
        Attendance.date.between(first_day, last_day)
    ).all()

    attendance_map = {a.date: a for a in attendance_records}
    attendance_ids = [record.id for record in attendance_records]

    logs_by_attendance = {}
    if attendance_ids:
        logs = db.query(AttendanceLog).filter(
            AttendanceLog.attendance_id.in_(attendance_ids),
            AttendanceLog.deleted == 0
        ).order_by(AttendanceLog.check_in.asc()).all()
        for log in logs:
            logs_by_attendance.setdefault(log.attendance_id, []).append(log)

    min_required_hours = attendance_service.get_min_required_hours(db)

    days = []
    current = first_day
    while current <= last_day:
        check_in = None
        check_out = None
        worked_hours = None
        work_percentage = None
        worked_duration = None
        leave_type = leave_dates.get(current)
        leave_description = _leave_description(leave_type)
        wfh_description = wfh_dates.get(current)

        if current in holiday_dates:
            status = "HOLIDAY"
        elif current in wfh_dates:
            status = "WORK_HOME"
        elif current in leave_dates:
            status = "LEAVE"
        else:
            record = attendance_map.get(current)
            if record:
                logs = logs_by_attendance.get(record.id, [])
                first_log = logs[0] if logs else None
                last_log = logs[-1] if logs else None
                computed_worked_hours, computed_worked_minutes = _worked_from_logs(logs, now_local)
                if record.check_in and record.check_out:
                    status = "PRESENT"
                    check_in = _safe(first_log, "check_in", record.check_in)
                    check_out = _safe(last_log, "check_out", record.check_out)
                    worked_hours = computed_worked_hours if computed_worked_hours is not None else record.worked_hours
                    worked_minutes = computed_worked_minutes
                    if worked_minutes is None and worked_hours is not None:
                        worked_minutes = int(round(worked_hours * 60))
                    if worked_minutes is not None:
                        worked_duration = {
                            "hours": worked_minutes // 60,
                            "minutes": worked_minutes % 60
                        }
                    if worked_hours is not None and min_required_hours:
                        work_percentage = round(
                            (worked_hours / min_required_hours) * 100, 2
                        )
                elif record.check_in and not record.check_out:
                    status = "INCOMPLETE"
                    check_in = _safe(first_log, "check_in", record.check_in)
                    worked_hours = computed_worked_hours if computed_worked_hours is not None else record.worked_hours
                    worked_minutes = computed_worked_minutes
                    if worked_minutes is None and worked_hours is not None:
                        worked_minutes = int(round(worked_hours * 60))
                    if worked_minutes is not None:
                        worked_duration = {
                            "hours": worked_minutes // 60,
                            "minutes": worked_minutes % 60
                        }
                    if worked_hours is not None and min_required_hours:
                        work_percentage = round(
                            (worked_hours / min_required_hours) * 100, 2
                        )
                else:
                    status = ""
            else:
                status = ""

        days.append({
            "date": current,
            "status": status,
            "leave_type": leave_type,
            "leave_description": leave_description,
            "wfh_description": wfh_description,
            "check_in": check_in,
            "check_out": check_out,
            "worked_hours": worked_hours,
            "worked_duration": worked_duration,
            "work_percentage": work_percentage,
            "min_required_hours": min_required_hours
        })
        current = date.fromordinal(current.toordinal() + 1)

    return days
