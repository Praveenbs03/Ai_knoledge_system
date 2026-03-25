from pydantic import BaseModel, Field

from app.models.task import TaskStatus


class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=512)
    description: str | None = None
    assigned_to_id: int
    document_id: int | None = None


class TaskUpdateStatus(BaseModel):
    status: TaskStatus


class TaskOut(BaseModel):
    id: int
    title: str
    description: str | None
    status: TaskStatus
    assigned_to_id: int
    created_by_id: int
    document_id: int | None

    model_config = {"from_attributes": True}
