from sqlalchemy import Column, Integer, Date, String, ForeignKey
from sqlalchemy.orm import relationship
from app.database.base_model import BaseModel


class Leave(BaseModel):

    __tablename__ = "leaves"

    employee_id = Column(Integer, ForeignKey("employees.id"))

    start_date = Column(Date, nullable=False)

    end_date = Column(Date, nullable=False)

    leave_type = Column(String, default="LEAVE")

    status = Column(String, default="PENDING")

    employee = relationship("Employee", back_populates="leaves")

    @property
    def leave_type_description(self) -> str:
        descriptions = {
            "CASUAL": "Casual leave",
            "SICK": "Sick leave"
        }
        return descriptions.get(self.leave_type, "Leave")
