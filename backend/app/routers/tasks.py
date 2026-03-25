from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_admin
from app.database import get_db
from app.models import ActivityAction, Task, TaskStatus, User
from app.schemas.tasks import TaskCreate, TaskOut, TaskUpdateStatus
from app.services.activity import log_activity

router = APIRouter(prefix="/tasks", tags=["tasks"])


@router.get("", response_model=list[TaskOut])
def list_tasks(
    db: Annotated[Session, Depends(get_db)],
    current: Annotated[User, Depends(get_current_user)],
    status_filter: TaskStatus | None = Query(None, alias="status"),
    assigned_to: int | None = Query(None, alias="assigned_to"),
):
    q = db.query(Task)
    if current.role is None or current.role.name != "admin":
        q = q.filter(Task.assigned_to_id == current.id)
    if status_filter is not None:
        q = q.filter(Task.status == status_filter)
    if assigned_to is not None:
        if (current.role is None or current.role.name != "admin") and assigned_to != current.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot filter other users")
        q = q.filter(Task.assigned_to_id == assigned_to)
    rows = q.order_by(Task.created_at.desc()).all()
    return rows


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(
    body: TaskCreate,
    db: Annotated[Session, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
):
    assignee = db.query(User).filter(User.id == body.assigned_to_id).first()
    if not assignee:
        raise HTTPException(status_code=400, detail="Assignee not found")
    task = Task(
        title=body.title,
        description=body.description,
        assigned_to_id=body.assigned_to_id,
        created_by_id=admin.id,
        document_id=body.document_id,
        status=TaskStatus.pending,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


@router.patch("/{task_id}", response_model=TaskOut)
def update_task_status(
    task_id: int,
    body: TaskUpdateStatus,
    db: Annotated[Session, Depends(get_db)],
    current: Annotated[User, Depends(get_current_user)],
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if current.role is None or current.role.name != "admin":
        if task.assigned_to_id != current.id:
            raise HTTPException(status_code=403, detail="Not assigned to you")
        if task.status == TaskStatus.completed:
            raise HTTPException(status_code=400, detail="Task already completed")
        if body.status != TaskStatus.completed:
            raise HTTPException(status_code=400, detail="Users may only mark tasks completed")
    prev = task.status
    task.status = body.status
    if prev != body.status:
        log_activity(
            db,
            user_id=current.id,
            action=ActivityAction.task_update,
            meta={"task_id": task_id, "from": prev.value, "to": body.status.value},
        )
    db.commit()
    db.refresh(task)
    return task
