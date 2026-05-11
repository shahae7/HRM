from datetime import date, datetime, timezone, timedelta
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from pydantic import BaseModel, ConfigDict


try:
    IST_TZ = ZoneInfo("Asia/Kolkata")
except ZoneInfoNotFoundError:
    # Fallback to fixed IST offset if tzdata is not available
    IST_TZ = timezone(timedelta(hours=5, minutes=30))


class BaseSchema(BaseModel):
    model_config = ConfigDict(
        from_attributes=True,
        json_encoders={
            date: lambda v: v.isoformat(),
            datetime: lambda v: (
                v.astimezone(IST_TZ).isoformat()
                if v.tzinfo
                else v.replace(tzinfo=IST_TZ).isoformat()
            ),
        }
    )


class MessageResponse(BaseSchema):
    message: str
