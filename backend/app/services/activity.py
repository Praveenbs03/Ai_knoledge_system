from sqlalchemy.orm import Session

from app.models import ActivityAction, ActivityLog


def log_activity(
    db: Session,
    *,
    user_id: int | None,
    action: ActivityAction,
    meta: dict | None = None,
) -> None:
    db.add(ActivityLog(user_id=user_id, action=action, meta=meta))
