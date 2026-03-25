from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload

from app.core.deps import require_admin
from app.database import get_db
from app.models import User
from app.schemas.auth import UserPublic

router = APIRouter(prefix="/users", tags=["users"])


@router.get("", response_model=list[UserPublic])
def list_users_for_assignment(
    db: Annotated[Session, Depends(get_db)],
    _: Annotated[User, Depends(require_admin)],
):
    rows = db.query(User).options(joinedload(User.role)).order_by(User.id.asc()).all()
    return [
        UserPublic(id=u.id, email=u.email, full_name=u.full_name, role=u.role.name)
        for u in rows
        if u.role
    ]
