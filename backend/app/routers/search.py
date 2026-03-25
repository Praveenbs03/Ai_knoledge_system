from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.database import get_db
from app.models import ActivityAction, Document, User
from app.schemas.search import SearchHit, SearchRequest, SearchResponse
from app.services.activity import log_activity
from app.services.embeddings import embed_query
from app.services.vector_store import query_chunks

router = APIRouter(prefix="/search", tags=["search"])


@router.post("", response_model=SearchResponse)
def semantic_search(
    body: SearchRequest,
    db: Annotated[Session, Depends(get_db)],
    current: Annotated[User, Depends(get_current_user)],
):
    q_emb = embed_query(body.query)
    raw = query_chunks(q_emb, top_k=body.top_k)
    ids = (raw.get("ids") or [[]])[0] or []
    documents = (raw.get("documents") or [[]])[0] or []
    metadatas = (raw.get("metadatas") or [[]])[0] or []
    distances = (raw.get("distances") or [[]])[0] or []

    doc_ids: list[int] = []
    for meta in metadatas:
        if meta and meta.get("document_id") is not None:
            try:
                doc_ids.append(int(meta["document_id"]))
            except (TypeError, ValueError):
                continue
    id_to_name: dict[int, str] = {}
    if doc_ids:
        for d in db.query(Document).filter(Document.id.in_(set(doc_ids))).all():
            id_to_name[d.id] = d.filename

    results: list[SearchHit] = []
    for i, _cid in enumerate(ids):
        meta = metadatas[i] if i < len(metadatas) else {}
        did = int(meta["document_id"]) if meta and meta.get("document_id") is not None else -1
        chunk = documents[i] if i < len(documents) else ""
        dist = float(distances[i]) if i < len(distances) else None
        results.append(
            SearchHit(
                document_id=did,
                filename=id_to_name.get(did),
                chunk=chunk or "",
                distance=dist,
            )
        )

    log_activity(
        db,
        user_id=current.id,
        action=ActivityAction.search,
        meta={"query": body.query, "result_count": len(results)},
    )
    db.commit()
    return SearchResponse(query=body.query, results=results)
