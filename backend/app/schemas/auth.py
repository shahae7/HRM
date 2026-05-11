from pydantic import EmailStr
from app.schemas.base import BaseSchema

class Register(BaseSchema):

    email: str
    password: str
    role: str


class Login(BaseSchema):

    email: str
    password: str



class SetPassword(BaseSchema):

    first_name: str
    last_name: str
    email: EmailStr
    password: str
    confirm_password: str


class AuthUserResponse(BaseSchema):
    id: int
    firstname: str | None = None
    lastname: str | None = None
    email: str
    role: str
    employee_id: int | None = None


class LoginResponse(BaseSchema):
    access_token: str
    token_type: str
    employee_id: int | None = None
    user: AuthUserResponse


class AccessTokenResponse(BaseSchema):
    access_token: str
