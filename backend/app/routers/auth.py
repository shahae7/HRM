from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.database.session import SessionLocal
from app.schemas.auth import Login, LoginResponse, AccessTokenResponse
from app.schemas.base import MessageResponse
from app.services.auth_service import register_user, login_user, refresh_tokens, logout_user, change_user_password
from app.services import otp_service
from app.models.otp import OTP
from app.models.employee import Employee
from app.models.user import Role
from app.schemas.auth import SetPassword
from fastapi import Response, Request
from app.schemas.otp import EmailRequest, VerifySignupOTP, VerifyForgotOTP, ResetPassword
from app.core.config import settings
from app.dependencies.auth import get_current_user


router = APIRouter(
    prefix="/auth",
    tags=["Auth"]
)


def get_db():

    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


# -----------------------
# LOGIN
# -----------------------

@router.post("/login", response_model=LoginResponse, response_model_exclude_none=True)
def login(data: Login, response: Response, db: Session = Depends(get_db)):

    access_token, refresh_token, user = login_user(
        db,
        data.email,
        data.password
    )

    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60
    )

    employee_id = None
    if user.role == Role.EMPLOYEE or getattr(user.role, "value", None) == "EMPLOYEE":
        employee = db.query(Employee).filter(
            Employee.user_id == user.id,
            Employee.deleted == 0
        ).first()
        if not employee:
            employee = db.query(Employee).filter(
                func.lower(func.trim(Employee.email)) == func.lower(func.trim(user.email)),
                Employee.deleted == 0
            ).first()
            if employee and employee.user_id != user.id:
                employee.user_id = user.id
                db.commit()
        if employee:
            employee_id = employee.id

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "employee_id": employee_id,
        "user": {
            "id": user.id,
            "firstname": user.first_name,
            "lastname": user.last_name,
            "email": user.email,
            "role": user.role,
            "employee_id": employee_id
        }
    }

# -----------------------
# SEND SIGNUP OTP
# -----------------------

@router.post("/send-signup-otp", response_model=MessageResponse, response_model_exclude_none=True)
async def send_signup_otp(
    data: EmailRequest,
    db: Session = Depends(get_db)
):

    await otp_service.send_signup_otp(db, data.email)

    return {"message": "OTP sent"}


# -----------------------
# VERIFY OTP
# -----------------------

@router.post("/verify-signup-otp", response_model=MessageResponse, response_model_exclude_none=True)
def verify_signup_otp(
    data: VerifySignupOTP,
    db: Session = Depends(get_db)
):

    record = otp_service.verify_otp(
        db,
        data.email,
        data.otp,
        "signup"
    )

    if not record:
        raise HTTPException(status_code=400, detail="Invalid OTP")

    record.verified = True
    db.commit()

    return {"message": "OTP verified"}

# -----------------------
# VERIFY FORGOT PASSWORD OTP
# -----------------------

@router.post("/verify-forgot-otp", response_model=MessageResponse, response_model_exclude_none=True)
def verify_forgot_otp(
    data: VerifyForgotOTP,
    db: Session = Depends(get_db)
):

    record = otp_service.verify_otp(
        db,
        data.email,
        data.otp,
        "forgot_password"
    )

    if not record:
        raise HTTPException(status_code=400, detail="Invalid OTP")

    return {"message": "OTP verified"}

#-----------------------------
# SET PASSWORD
#-----------------------------
@router.post("/set-password", response_model=MessageResponse, response_model_exclude_none=True)
def set_password(
    data: SetPassword,
    db: Session = Depends(get_db)
):

    if data.password != data.confirm_password:
        raise HTTPException(
            status_code=400,
            detail="Passwords do not match"
        )

    otp_record = db.query(OTP).filter(
        OTP.email == data.email,
        OTP.purpose == "signup",
        OTP.verified == True
    ).first()

    if not otp_record:
        raise HTTPException(
            status_code=400,
            detail="OTP not verified"
        )

    user = register_user(
        db,
        data.first_name,
        data.last_name,
        data.email,
        data.password,
        
    )

    db.delete(otp_record)
    db.commit()

    return {"message": "Account created successfully"}
# -----------------------
# FORGOT PASSWORD
# -----------------------

@router.post("/forgot-password", response_model=MessageResponse, response_model_exclude_none=True)
async def forgot_password(
    data: EmailRequest,
    db: Session = Depends(get_db)
):

    await otp_service.send_forgot_password_otp(
        db,
        data.email
    )

    return {"message": "OTP sent"}

# -----------------------
# CHANGE PASSWORD (TOKEN)
# -----------------------

@router.post("/change-password", response_model=MessageResponse, response_model_exclude_none=True)
def change_password(
    data: ResetPassword,
    db: Session = Depends(get_db),
    user = Depends(get_current_user)
):

    return change_user_password(
        db,
        user,
        data.password,
        data.confirm_password
    )


@router.post("/refresh", response_model=AccessTokenResponse, response_model_exclude_none=True)
def refresh_token(request: Request, response: Response, db: Session = Depends(get_db)):

    refresh_token = request.cookies.get("refresh_token")

    if not refresh_token:
        raise HTTPException(status_code=401, detail="Refresh token missing")

    access_token, new_refresh_token = refresh_tokens(db, refresh_token)

    response.set_cookie(
        key="refresh_token",
        value=new_refresh_token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60
    )

    return {
        "access_token": access_token
    }


@router.post("/logout", response_model=MessageResponse, response_model_exclude_none=True)
def logout(request: Request, response: Response, db: Session = Depends(get_db)):

    refresh_token = request.cookies.get("refresh_token")

    if refresh_token:
        logout_user(db, refresh_token)

    response.delete_cookie("refresh_token")

    return {"message": "Logged out"}
