from pydantic import EmailStr
from app.schemas.base import BaseSchema


class EmailRequest(BaseSchema):
    email: EmailStr


class VerifySignupOTP(BaseSchema):
    email: EmailStr
    otp: str


class VerifyForgotOTP(BaseSchema):
    email: EmailStr
    otp: str


class ResetPassword(BaseSchema):
    password: str
    confirm_password: str
