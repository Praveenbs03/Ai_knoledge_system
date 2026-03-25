from datetime import datetime

from pydantic import BaseModel


class DocumentOut(BaseModel):
    id: int
    filename: str
    mime_type: str
    chunk_count: int
    uploaded_by_id: int
    created_at: datetime | None = None
    text_preview: str | None = None

    model_config = {"from_attributes": True}
