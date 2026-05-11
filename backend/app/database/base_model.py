from sqlalchemy import Column, Integer, DateTime, ForeignKey
from datetime import datetime
from app.database.base import Base


class BaseModel(Base):

    __abstract__ = True

    id = Column(Integer, primary_key=True)

    created_by = Column(Integer, ForeignKey("users.id"))

    updated_by = Column(Integer, ForeignKey("users.id"), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)

    updated_at = Column(DateTime, nullable=True)

    deleted = Column(Integer, default=0)