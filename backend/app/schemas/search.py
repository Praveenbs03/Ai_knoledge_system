from pydantic import BaseModel, Field


class SearchRequest(BaseModel):
    query: str = Field(..., min_length=1)
    top_k: int = Field(8, ge=1, le=50)


class SearchHit(BaseModel):
    document_id: int
    filename: str | None = None
    chunk: str
    distance: float | None = None


class SearchResponse(BaseModel):
    query: str
    results: list[SearchHit]
