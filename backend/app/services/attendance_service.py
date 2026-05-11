from datetime import datetime, date, timezone, timedelta
import logging
from sqlalchemy.orm import Session, selectinload, joinedload
from fastapi import HTTPException
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from app.models.attendance import Attendance
from app.models.attendance_log import AttendanceLog
from app.models.attendance_settings import AttendanceSettings
from app.models.employee import Employee
from app.models.leave import Leave
from app.models.wfh_request import WfhRequest
from app.models.holiday import Holiday
from app.models.user import User
from app.utils.pagination import paginate
from app.utils.email import send_email_template
from app.utils.redis_client import get_redis
import asyncio

logger = logging.getLogger(__name__)

DEFAULT_MIN_REQUIRED_HOURS = 9.0
try:
    IST_TZ = ZoneInfo("Asia/Kolkata")
except ZoneInfoNotFoundError:
    # Fallback to fixed IST offset if tzdata is not available
    IST_TZ = timezone(timedelta(hours=5, minutes=30))


def _safe(obj, field: str, default=None):
    return getattr(obj, field, default) if obj else default


def _normalize_local(value: datetime, tz) -> datetime:
    if value.tzinfo:
        return value.astimezone(tz).replace(tzinfo=None)
    return value


def _local_date(value: datetime, tz) -> date:
    return _normalize_local(value, tz).date()


def _leave_description(leave_type: str | None) -> str | None:
    descriptions = {
        "CASUAL": "Casual leave",
        "SICK": "Sick leave"
    }
    if not leave_type:
        return None
    return descriptions.get(leave_type, "Leave")


def _get_leave_for_date(db: Session, employee_id: int, target_date: date):
    return db.query(Leave).filter(
        Leave.employee_id == employee_id,
        Leave.deleted == 0,
        Leave.status == "APPROVED",
        Leave.start_date <= target_date,
        Leave.end_date >= target_date
    ).first()


def _get_wfh_for_date(db: Session, employee_id: int, target_date: date):
    return db.query(WfhRequest).filter(
        WfhRequest.employee_id == employee_id,
        WfhRequest.deleted == 0,
        WfhRequest.status == "APPROVED",
        WfhRequest.start_date <= target_date,
        WfhRequest.end_date >= target_date
    ).first()


def _get_employee_for_user(db: Session, user):

    employee = db.query(Employee).filter(
        Employee.user_id == user.id,
        Employee.deleted == 0
    ).first()

    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    return employee


def _get_min_required_hours(db: Session) -> float:

    settings = db.query(AttendanceSettings).filter(
        AttendanceSettings.deleted == 0
    ).first()

    if not settings:
        settings = AttendanceSettings(
            min_required_hours=DEFAULT_MIN_REQUIRED_HOURS
        )
        db.add(settings)
        db.commit()
        db.refresh(settings)

    return settings.min_required_hours


def update_min_required_hours(db: Session, hours: float, admin_id: int):

    if hours <= 0:
        raise HTTPException(status_code=400, detail="Minimum hours must be greater than 0")

    settings = db.query(AttendanceSettings).filter(
        AttendanceSettings.deleted == 0
    ).first()

    if not settings:
        settings = AttendanceSettings(
            min_required_hours=hours,
            created_by=admin_id
        )
        db.add(settings)
    else:
        settings.min_required_hours = hours
        settings.updated_by = admin_id

    db.commit()
    db.refresh(settings)

    return settings


def get_min_required_hours(db: Session) -> float:

    return _get_min_required_hours(db)


def _build_attendance_payload(
    db: Session,
    record: Attendance,
    leave_by_date: dict[date, str] | None = None,
    wfh_by_date: dict[date, str] | None = None
):

    min_required_hours = _get_min_required_hours(db)
    work_percentage = None

    if record.worked_hours is not None and min_required_hours:
        work_percentage = round((record.worked_hours / min_required_hours) * 100, 2)

    logs = getattr(record, "logs", None)
    if logs is None:
        logs = db.query(AttendanceLog).filter(
            AttendanceLog.attendance_id == record.id,
            AttendanceLog.deleted == 0
        ).order_by(AttendanceLog.check_in.asc()).all()
    else:
        logs = [log for log in logs if log.deleted == 0]

    worked_minutes = None
    worked_time = None
    if logs:
        total_seconds = 0
        for log in logs:
            if log.check_in and log.check_out:
                total_seconds += (log.check_out - log.check_in).total_seconds()
            elif log.worked_hours is not None:
                total_seconds += log.worked_hours * 3600
        if total_seconds > 0:
            worked_minutes = int(round(total_seconds / 60))
    if worked_minutes is None and record.worked_hours is not None:
        worked_minutes = int(round(record.worked_hours * 60))
    if worked_minutes is not None:
        hours_part = worked_minutes // 60
        minutes_part = worked_minutes % 60
        worked_time = f"{hours_part}:{minutes_part:02d}"

    leave_type = None
    leave_description = None
    wfh_description = None

    if leave_by_date is not None:
        leave_type = leave_by_date.get(record.date)
        leave_description = _leave_description(leave_type)
    else:
        leave = _get_leave_for_date(db, record.employee_id, record.date)
        leave_type = _safe(leave, "leave_type")
        leave_description = _leave_description(leave_type)

    if wfh_by_date is not None:
        wfh_description = wfh_by_date.get(record.date)
    else:
        wfh = _get_wfh_for_date(db, record.employee_id, record.date)
        wfh_description = _safe(wfh, "description")

    return {
        "id": record.id,
        "employee_id": record.employee_id,
        "date": record.date,
        "leave_type": leave_type,
        "leave_description": leave_description,
        "wfh_description": wfh_description,
        "check_in": record.check_in,
        "check_out": record.check_out,
        "worked_hours": record.worked_hours,
        "worked_minutes": worked_minutes,
        "worked_time": worked_time,
        "min_required_hours": min_required_hours,
        "work_percentage": work_percentage,
        "logs": logs
    }


def _get_open_log_for_employee(db: Session, employee_id: int):

    return db.query(AttendanceLog).join(
        Attendance, AttendanceLog.attendance_id == Attendance.id
    ).filter(
        Attendance.employee_id == employee_id,
        AttendanceLog.check_out == None,
        AttendanceLog.deleted == 0,
        Attendance.deleted == 0
    ).order_by(AttendanceLog.check_in.desc()).first()


def check_in(db: Session, user, location=None):

    employee = _get_employee_for_user(db, user)
    tz = IST_TZ
    now_local = datetime.now(tz).replace(tzinfo=None)
    today = now_local.date()

    record = db.query(Attendance).filter(
        Attendance.employee_id == employee.id,
        Attendance.date == today,
        Attendance.deleted == 0
    ).first()

    existing_open_log = _get_open_log_for_employee(db, employee.id)
    if existing_open_log:
        if _local_date(existing_open_log.check_in, tz) != today:
            raise HTTPException(
                status_code=400,
                detail="Previous day check-in is still open, contact admin"
            )
        raise HTTPException(status_code=400, detail="Already checked in, check out first")

    now = now_local

    if not record:
        record = Attendance(
            employee_id=employee.id,
            date=today,
            check_in=now,
            created_by=user.id
        )
        db.add(record)
        db.flush()
    else:
        if not record.check_in or now < record.check_in:
            record.check_in = now
        record.updated_by = user.id

    check_in_latitude = _safe(location, "latitude")
    check_in_longitude = _safe(location, "longitude")
    check_in_address_line1 = _safe(location, "address_line1")
    check_in_address_line2 = _safe(location, "address_line2")
    log = AttendanceLog(
        attendance_id=record.id,
        check_in=now,
        check_in_latitude=check_in_latitude,
        check_in_longitude=check_in_longitude,
        check_in_address_line1=check_in_address_line1,
        check_in_address_line2=check_in_address_line2,
        created_by=user.id
    )

    db.add(log)
    db.commit()
    db.refresh(record)

    return _build_attendance_payload(db, record)


def check_out(db: Session, user, location=None):

    employee = _get_employee_for_user(db, user)
    tz = IST_TZ
    now_local = datetime.now(tz).replace(tzinfo=None)
    today = now_local.date()

    record = db.query(Attendance).filter(
        Attendance.employee_id == employee.id,
        Attendance.date == today,
        Attendance.deleted == 0
    ).first()

    if not record:
        raise HTTPException(status_code=400, detail="Check-in required")

    open_log = _get_open_log_for_employee(db, employee.id)

    if not open_log:
        raise HTTPException(status_code=400, detail="No active check-in found")
    if _local_date(open_log.check_in, tz) != today:
        raise HTTPException(
            status_code=400,
            detail="Cross-day check-out is not allowed, contact admin"
        )

    now = now_local
    open_log.check_out = now
    open_log.updated_by = user.id

    check_out_latitude = _safe(location, "latitude")
    check_out_longitude = _safe(location, "longitude")
    check_out_address_line1 = _safe(location, "address_line1")
    check_out_address_line2 = _safe(location, "address_line2")
    open_log.check_out_latitude = check_out_latitude
    open_log.check_out_longitude = check_out_longitude
    open_log.check_out_address_line1 = check_out_address_line1
    open_log.check_out_address_line2 = check_out_address_line2

    delta = _normalize_local(open_log.check_out, tz) - _normalize_local(open_log.check_in, tz)
    open_log.worked_hours = round(delta.total_seconds() / 3600, 2)

    record.check_out = now
    record.updated_by = user.id

    logs = db.query(AttendanceLog).filter(
        AttendanceLog.attendance_id == record.id,
        AttendanceLog.check_out != None,
        AttendanceLog.deleted == 0
    ).all()

    total_hours = sum(log.worked_hours or 0 for log in logs)
    record.worked_hours = round(total_hours, 2) if logs else None

    db.commit()
    db.refresh(record)

    return _build_attendance_payload(db, record)


def get_attendance(
    db: Session,
    employee_id: int,
    start_date: date | None,
    end_date: date | None,
    sort_by: str = "date",
    sort_order: str = "desc",
    limit: int = 50,
    offset: int = 0
):

    query = db.query(Attendance).options(
        joinedload(Attendance.employee),
        selectinload(Attendance.logs)
    ).filter(
        Attendance.employee_id == employee_id,
        Attendance.deleted == 0
    )

    if start_date and end_date:
        query = query.filter(Attendance.date.between(start_date, end_date))

    sort_by = (sort_by or "date").lower()
    sort_order = (sort_order or "desc").lower()
    sort_desc = sort_order != "asc"

    if sort_by == "worked_hours" or sort_by == "work_percentage":
        order_col = Attendance.worked_hours
    else:
        order_col = Attendance.date

    if sort_desc:
        order_col = order_col.desc()
    else:
        order_col = order_col.asc()

    page = paginate(query.order_by(order_col), limit, offset)

    leave_by_date: dict[date, str] = {}
    wfh_by_date: dict[date, str] = {}

    if page["data"]:
        dates = [record.date for record in page["data"]]
        date_start = min(dates)
        date_end = max(dates)

        leaves = db.query(Leave).filter(
            Leave.employee_id == employee_id,
            Leave.deleted == 0,
            Leave.status == "APPROVED",
            Leave.start_date <= date_end,
            Leave.end_date >= date_start
        ).all()

        for leave in leaves:
            start = max(leave.start_date, date_start)
            end = min(leave.end_date, date_end)
            current = start
            while current <= end:
                leave_by_date[current] = leave.leave_type
                current = date.fromordinal(current.toordinal() + 1)

        wfh_requests = db.query(WfhRequest).filter(
            WfhRequest.employee_id == employee_id,
            WfhRequest.deleted == 0,
            WfhRequest.status == "APPROVED",
            WfhRequest.start_date <= date_end,
            WfhRequest.end_date >= date_start
        ).all()

        for wfh in wfh_requests:
            start = max(wfh.start_date, date_start)
            end = min(wfh.end_date, date_end)
            current = start
            while current <= end:
                wfh_by_date[current] = wfh.description
                current = date.fromordinal(current.toordinal() + 1)

    data = [
        {
            **_build_attendance_payload(db, record, leave_by_date, wfh_by_date),
            "employee_name": _safe(record.employee, "name"),
            "employee_email": _safe(record.employee, "email")
        }
        for record in page["data"]
    ]

    return {
        "total": page["total"],
        "total_count": page["total_count"],
        "limit": page["limit"],
        "offset": page["offset"],
        "data": data
    }


def get_attendance_logs(
    db: Session,
    employee_id: int,
    start_date: date | None,
    end_date: date | None,
    sort_order: str = "desc",
    limit: int = 50,
    offset: int = 0
):

    query = db.query(AttendanceLog).options(
        joinedload(AttendanceLog.attendance).joinedload(Attendance.employee)
    ).join(
        Attendance, AttendanceLog.attendance_id == Attendance.id
    ).filter(
        Attendance.employee_id == employee_id,
        Attendance.deleted == 0,
        AttendanceLog.deleted == 0
    )

    if start_date and end_date:
        query = query.filter(Attendance.date.between(start_date, end_date))

    sort_order = (sort_order or "desc").lower()
    order_col = AttendanceLog.check_in.desc() if sort_order != "asc" else AttendanceLog.check_in.asc()

    page = paginate(query.order_by(order_col), limit, offset)

    data = []
    for log in page["data"]:
        attendance = log.attendance
        employee = _safe(attendance, "employee")
        data.append({
            "id": log.id,
            "attendance_id": _safe(attendance, "id"),
            "attendance_date": _safe(attendance, "date"),
            "employee_id": _safe(attendance, "employee_id"),
            "employee_name": _safe(employee, "name"),
            "employee_email": _safe(employee, "email"),
            "check_in": log.check_in,
            "check_out": log.check_out,
            "worked_hours": log.worked_hours,
            "check_in_latitude": log.check_in_latitude,
            "check_in_longitude": log.check_in_longitude,
            "check_in_address_line1": log.check_in_address_line1,
            "check_in_address_line2": log.check_in_address_line2,
            "check_out_latitude": log.check_out_latitude,
            "check_out_longitude": log.check_out_longitude,
            "check_out_address_line1": log.check_out_address_line1,
            "check_out_address_line2": log.check_out_address_line2
        })

    return {
        "total": page["total"],
        "total_count": page["total_count"],
        "limit": page["limit"],
        "offset": page["offset"],
        "data": data
    }


def notify_missing_checkout(db: Session):

    min_required_hours = _get_min_required_hours(db)
    if not min_required_hours:
        return {"notified": 0}

    redis_client = get_redis()
    if not redis_client:
        logger.warning("Redis not configured; skipping missing checkout notifications")
        return {"notified": 0}
    try:
        redis_client.ping()
    except Exception:
        logger.warning("Redis not available; skipping missing checkout notifications")
        return {"notified": 0}

    threshold_seconds = min_required_hours * 3600
    now = datetime.now(IST_TZ).replace(tzinfo=None)

    query = db.query(AttendanceLog, Attendance, Employee).join(
        Attendance, AttendanceLog.attendance_id == Attendance.id
    ).join(
        Employee, Attendance.employee_id == Employee.id
    ).filter(
        AttendanceLog.check_out == None,
        AttendanceLog.deleted == 0,
        Attendance.deleted == 0,
        Employee.deleted == 0
    )

    to_notify = []
    for log, attendance, employee in query.all():
        key = f"attendance_log_notified:{log.id}"
        try:
            if redis_client.exists(key):
                continue
        except Exception:
            logger.warning("Redis check failed; skipping notification cache")

        elapsed = (now - _normalize_local(log.check_in, IST_TZ)).total_seconds()
        if elapsed >= threshold_seconds:
            to_notify.append((log, attendance, employee))

    notified_count = 0
    for log, attendance, employee in to_notify:
        admin = None
        if employee.created_by:
            admin = db.query(User).filter(
                User.id == employee.created_by
            ).first()

        if admin and admin.email:
            worked_minutes = int(round((now - _normalize_local(log.check_in, IST_TZ)).total_seconds() / 60))
            hours_part = worked_minutes // 60
            minutes_part = worked_minutes % 60
            worked_time = f"{hours_part}:{minutes_part:02d}"

            subject = "Employee did not check out"
            asyncio.run(send_email_template(
                admin.email,
                subject,
                "missing_checkout.html",
                {
                    "admin_name": admin.first_name or "Admin",
                    "employee_name": employee.name,
                    "employee_email": employee.email,
                    "check_in_time": log.check_in,
                    "elapsed_time": f"{worked_time} hours"
                }
            ))

        try:
            redis_client.set(key, "1", ex=60 * 60 * 24 * 7, nx=True)
        except Exception:
            logger.warning("Redis write failed; notification cache not updated")
        notified_count += 1

    return {"notified": notified_count}


def get_daily_attendance(
    db: Session,
    target_date: date,
    employee_id: int | None = None
):

    employees_query = db.query(Employee).filter(
        Employee.deleted == 0
    )

    if employee_id:
        employees_query = employees_query.filter(Employee.id == employee_id)

    employees = employees_query.order_by(Employee.id.asc()).all()

    employee_ids = [emp.id for emp in employees]

    attendance_records = db.query(Attendance).options(
        selectinload(Attendance.logs),
        joinedload(Attendance.employee)
    ).filter(
        Attendance.employee_id.in_(employee_ids),
        Attendance.date == target_date,
        Attendance.deleted == 0
    ).all()

    attendance_map = {record.employee_id: record for record in attendance_records}

    logs_by_attendance = {}
    for record in attendance_records:
        logs_by_attendance[record.id] = [log for log in (record.logs or []) if log.deleted == 0]

    leaves = db.query(Leave).filter(
        Leave.employee_id.in_(employee_ids),
        Leave.deleted == 0,
        Leave.status == "APPROVED",
        Leave.start_date <= target_date,
        Leave.end_date >= target_date
    ).all()

    leave_map = {leave.employee_id: leave.leave_type for leave in leaves}

    wfh_requests = db.query(WfhRequest).filter(
        WfhRequest.employee_id.in_(employee_ids),
        WfhRequest.deleted == 0,
        WfhRequest.status == "APPROVED",
        WfhRequest.start_date <= target_date,
        WfhRequest.end_date >= target_date
    ).all()

    wfh_map = {wfh.employee_id: wfh.description for wfh in wfh_requests}

    holiday = db.query(Holiday).filter(
        Holiday.deleted == 0,
        Holiday.date == target_date
    ).first()

    is_holiday = bool(holiday)
    min_required_hours = _get_min_required_hours(db)

    data = []
    for emp in employees:
        record = attendance_map.get(emp.id)
        logs = logs_by_attendance.get(record.id, []) if record else []

        first_log = logs[0] if logs else None
        last_log = logs[-1] if logs else None

        check_in = _safe(first_log, "check_in")
        check_out = _safe(last_log, "check_out")

        check_in_line1 = _safe(first_log, "check_in_address_line1")
        check_in_line2 = _safe(first_log, "check_in_address_line2")

        check_out_line1 = _safe(last_log, "check_out_address_line1")
        check_out_line2 = _safe(last_log, "check_out_address_line2")

        worked_hours = _safe(record, "worked_hours")
        worked_minutes = None
        worked_time = None
        if logs:
            total_seconds = 0
            for log in logs:
                if log.check_in and log.check_out:
                    total_seconds += (log.check_out - log.check_in).total_seconds()
                elif log.worked_hours is not None:
                    total_seconds += log.worked_hours * 3600
            if total_seconds > 0:
                worked_minutes = int(round(total_seconds / 60))
        if worked_minutes is None and worked_hours is not None:
            worked_minutes = int(round(worked_hours * 60))
        if worked_minutes is not None:
            hours_part = worked_minutes // 60
            minutes_part = worked_minutes % 60
            worked_time = f"{hours_part}:{minutes_part:02d}"

        work_percentage = None
        if worked_hours is not None and min_required_hours:
            work_percentage = round((worked_hours / min_required_hours) * 100, 2)

        leave_type = leave_map.get(emp.id)
        leave_description = _leave_description(leave_type)
        wfh_description = wfh_map.get(emp.id)

        if is_holiday:
            status = "HOLIDAY"
        elif emp.id in wfh_map:
            status = "WORK_HOME"
        elif emp.id in leave_map:
            status = "LEAVE"
        else:
            if record and check_in and check_out:
                status = "PRESENT"
            elif record and check_in and not check_out:
                status = "INCOMPLETE"
            else:
                status = ""

        data.append({
            "employee_id": emp.id,
            "employee_name": emp.name,
            "employee_email": emp.email,
            "date": target_date,
            "status": status,
            "leave_type": leave_type,
            "leave_description": leave_description,
            "wfh_description": wfh_description,
            "check_in": check_in,
            "check_out": check_out,
            "check_in_latitude": _safe(first_log, "check_in_latitude"),
            "check_in_longitude": _safe(first_log, "check_in_longitude"),
            "check_in_address_line1": check_in_line1,
            "check_in_address_line2": check_in_line2,
            "check_out_latitude": _safe(last_log, "check_out_latitude"),
            "check_out_longitude": _safe(last_log, "check_out_longitude"),
            "check_out_address_line1": check_out_line1,
            "check_out_address_line2": check_out_line2,
            "worked_hours": worked_hours,
            "worked_minutes": worked_minutes,
            "worked_time": worked_time,
            "min_required_hours": min_required_hours,
            "work_percentage": work_percentage,
            "logs": logs
        })

    return {
        "date": target_date,
        "total_employees": len(employees),
        "data": data
    }
