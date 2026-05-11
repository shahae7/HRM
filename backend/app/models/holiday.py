from sqlalchemy import Column, Date, String
from app.database.base_model import BaseModel


class Holiday(BaseModel):

    __tablename__ = "holidays"

    date = Column(Date, nullable=False)

    title = Column(String, nullable=False)
