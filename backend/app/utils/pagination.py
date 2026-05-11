from sqlalchemy.orm import Query
from sqlalchemy import or_

def paginate(query: Query, limit: int = 10, offset: int = 0, max_limit: int = 100):

    limit = min(max(limit, 1), max_limit)
    offset = max(offset, 0)

    total = query.count()

    data = query.offset(offset).limit(limit).all()

    return {
        "total": total,
        "total_count": total,
        "limit": limit,
        "offset": offset,
        "data": data
    }

def apply_search(query, model, search: str, fields: list):

    if not search:
        return query

    filters = []

    for field in fields:
        filters.append(
            getattr(model, field).ilike(f"%{search}%")
        )

    return query.filter(or_(*filters))    
