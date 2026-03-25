from collections import Counter
from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config import settings
from app.core.deps import require_admin
from app.database import get_db
from app.models import ActivityAction, ActivityLog, Task, TaskStatus, User
from app.schemas.analytics import AnalyticsResponse, TopQuery

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("", response_model=AnalyticsResponse)
def analytics(
    db: Annotated[Session, Depends(get_db)],
    _: Annotated[User, Depends(require_admin)],
):
    total_tasks = db.query(func.count(Task.id)).scalar() or 0
    pending = db.query(func.count(Task.id)).filter(Task.status == TaskStatus.pending).scalar() or 0
    completed = db.query(func.count(Task.id)).filter(Task.status == TaskStatus.completed).scalar() or 0

    if settings.use_sqlite_dev:
        search_rows = (
            db.query(ActivityLog)
            .filter(ActivityLog.action == ActivityAction.search, ActivityLog.meta.isnot(None))
            .all()
        )
        queries: list[str] = []
        for r in search_rows:
            if isinstance(r.meta, dict) and r.meta.get("query"):
                queries.append(str(r.meta["query"]))
        ctr = Counter(queries)
        top = [TopQuery(query=q, count=n) for q, n in ctr.most_common(10)]
    else:
        qtext = func.json_unquote(func.json_extract(ActivityLog.meta, "$.query"))
        rows = (
            db.query(qtext, func.count(ActivityLog.id))
            .filter(ActivityLog.action == ActivityAction.search, ActivityLog.meta.isnot(None))
            .group_by(qtext)
            .having(qtext.isnot(None))
            .order_by(func.count(ActivityLog.id).desc())
            .limit(10)
            .all()
        )
        top = [TopQuery(query=r[0], count=int(r[1])) for r in rows if r[0]]
    total_searches = (
        db.query(func.count(ActivityLog.id)).filter(ActivityLog.action == ActivityAction.search).scalar() or 0
    )

    return AnalyticsResponse(
        total_tasks=int(total_tasks),
        pending_tasks=int(pending),
        completed_tasks=int(completed),
        top_searches=top,
        total_searches=int(total_searches),
    )
