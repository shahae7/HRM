from sqlalchemy import Column, Integer, String, DateTime, Boolean
from datetime import datetime
from app.database.base import Base

class OTP(Base):

    __tablename__ = "otps"

    id = Column(Integer, primary_key=True)

    email = Column(String, index=True)

    otp = Column(String)

    purpose = Column(String)  # signup / forgot_password

    verified = Column(Boolean, default=False)

    created_at = Column(DateTime, default=datetime.utcnow)