from sqlalchemy.orm import Session
from app.models.holiday import Holiday
from app.utils.pagination import paginate


def create_holiday(db: Session, date, title, user_id: int):

    holiday = Holiday(
        date=date,
        title=title,
        created_by=user_id
    )

    db.add(holiday)
    db.commit()
    db.refresh(holiday)

    return holiday


def get_holidays(db: Session, start_date=None, end_date=None, limit: int = 50, offset: int = 0):

    query = db.query(Holiday).filter(
        Holiday.deleted == 0
    )

    if start_date and end_date:
        query = query.filter(Holiday.date.between(start_date, end_date))

    page = paginate(query.order_by(Holiday.date.desc()), limit, offset)

    return {
        "total": page["total"],
        "total_count": page["total_count"],
        "limit": page["limit"],
        "offset": page["offset"],
        "data": page["data"]
    }
