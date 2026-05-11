from sqlalchemy.orm import Session
from fastapi import HTTPException
from app.models.otp import OTP
from app.models.user import User
from app.utils.otp import generate_otp
from app.utils.email import send_email_template
from datetime import datetime, timedelta

async def send_signup_otp(db: Session, email: str):

    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(
            status_code=400,
            detail="This is an existing email use another email"
        )

    # delete previous OTPs for this email
    db.query(OTP).filter(
        OTP.email == email,
        OTP.purpose == "signup"
    ).delete(synchronize_session=False)

    db.commit()

    # generate new OTP
    otp_code = generate_otp()

    otp = OTP(
        email=email,
        otp=otp_code,
        purpose="signup"
    )

    db.add(otp)
    db.commit()

    await send_email_template(
        email,
        "Signup OTP",
        "otp_signup.html",
        {"otp": otp_code}
    )


async def send_forgot_password_otp(db: Session, email: str):

    # delete previous OTPs for this email
    db.query(OTP).filter(
        OTP.email == email,
        OTP.purpose == "forgot_password"
    ).delete(synchronize_session=False)

    db.commit()

    otp_code = generate_otp()

    otp = OTP(
        email=email,
        otp=otp_code,
        purpose="forgot_password"
    )

    db.add(otp)
    db.commit()

    await send_email_template(
        email,
        "Password Reset OTP",
        "otp_forgot_password.html",
        {"otp": otp_code}
    )

def verify_otp(db: Session, email: str, otp_code: str, purpose: str):

    record = db.query(OTP).filter(
        OTP.email == email,
        OTP.otp == otp_code,
        OTP.purpose == purpose
    ).first()

    if not record:
        return None

    # OTP expiry check (5 minutes)
    if datetime.utcnow() > record.created_at + timedelta(minutes=5):
        db.delete(record)
        db.commit()
        return None

    return record
