from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.security import create_access_token, verify_password
from app.database import get_db
from app.core.deps import get_current_user
from app.models import ActivityAction, User
from app.schemas.auth import LoginRequest, TokenResponse, UserPublic
from app.services.activity import log_activity

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenResponse)
def login(body: LoginRequest, db: Annotated[Session, Depends(get_db)]):
    user = (
        db.query(User)
        .options(joinedload(User.role))
        .filter(User.email == body.email)
        .first()
    )
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    token = create_access_token(
        sub=user.email,
        extra={"uid": user.id, "role": user.role.name if user.role else "user"},
    )
    log_activity(db, user_id=user.id, action=ActivityAction.login)
    db.commit()
    return TokenResponse(access_token=token)


@router.get("/me", response_model=UserPublic)
def me(current: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]):
    user = db.query(User).options(joinedload(User.role)).filter(User.id == current.id).first()
    assert user and user.role
    return UserPublic(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role.name,
    )
