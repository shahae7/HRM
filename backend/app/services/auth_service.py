from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.models.user import User
from app.models.refresh_token import RefreshToken
from app.core.security import hash_password, verify_password, create_access_token, create_refresh_token
from app.core.config import settings
from jose import jwt, JWTError


def register_user(db: Session, first_name, last_name, email, password):
    user = User(
        first_name=first_name,
        last_name=last_name,
        email=email,
        password=hash_password(password),
        role="ADMIN"
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


def _store_refresh_token(db: Session, user_id: int, token: str):

    expires_at = datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)

    record = RefreshToken(
        user_id=user_id,
        token=token,
        expires_at=expires_at
    )

    db.add(record)
    db.commit()

    return record


def _delete_refresh_token(db: Session, token: str):

    db.query(RefreshToken).filter(
        RefreshToken.token == token
    ).delete(synchronize_session=False)

    db.commit()


def login_user(db: Session, email, password):

    user = db.query(User).filter(User.email == email).first()

    if not user:
        raise HTTPException(status_code=401, detail="Invalid email")

    if not verify_password(password, user.password):
        raise HTTPException(status_code=401, detail="Invalid password")

    access_token = create_access_token({
        "sub": str(user.id),
        "email": user.email,
        "role": user.role
    })

    refresh_token = create_refresh_token({
        "sub": str(user.id),
        "email": user.email
    })

    _store_refresh_token(db, user.id, refresh_token)

    return access_token, refresh_token, user


def refresh_tokens(db: Session, refresh_token: str):

    try:
        payload = jwt.decode(
            refresh_token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    sub = payload.get("sub")

    record = db.query(RefreshToken).filter(
        RefreshToken.token == refresh_token
    ).first()

    if not record:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    if str(record.user_id) != str(sub):
        _delete_refresh_token(db, refresh_token)
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    if record.expires_at < datetime.utcnow():
        _delete_refresh_token(db, refresh_token)
        raise HTTPException(status_code=401, detail="Refresh token expired")

    user = db.query(User).filter(User.id == record.user_id).first()

    if not user:
        _delete_refresh_token(db, refresh_token)
        raise HTTPException(status_code=401, detail="User not found")

    # rotate refresh token
    _delete_refresh_token(db, refresh_token)

    new_refresh_token = create_refresh_token({
        "sub": str(user.id),
        "email": user.email
    })

    _store_refresh_token(db, user.id, new_refresh_token)

    new_access_token = create_access_token({
        "sub": str(user.id),
        "email": user.email,
        "role": user.role
    })

    return new_access_token, new_refresh_token


def logout_user(db: Session, refresh_token: str):

    _delete_refresh_token(db, refresh_token)

    return {"message": "Logged out"}


def change_user_password(db: Session, user: User, password: str, confirm_password: str):

    if password != confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match")

    db_user = db.query(User).filter(User.id == user.id).first()

    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")

    db_user.password = hash_password(password)
    db.commit()

    return {"message": "Password changed successfully"}
