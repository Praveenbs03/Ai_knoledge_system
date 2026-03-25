from pathlib import Path
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.config import settings
from app.core.deps import get_current_user, require_admin
from app.database import get_db
from app.models import ActivityAction, Document, User
from app.schemas.documents import DocumentOut
from app.services.activity import log_activity
from app.services.chunking import chunk_text
from app.services.embeddings import embed_texts
from app.services.text_extract import extract_text
from app.services.vector_store import upsert_chunks

router = APIRouter(prefix="/documents", tags=["documents"])

ALLOWED = {".txt", ".pdf"}


@router.get("", response_model=list[DocumentOut])
def list_documents(
    db: Annotated[Session, Depends(get_db)],
    _: Annotated[User, Depends(get_current_user)],
):
    rows = db.query(Document).order_by(Document.created_at.desc()).all()
    return rows


@router.post("", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
async def upload_document(
    db: Annotated[Session, Depends(get_db)],
    admin: Annotated[User, Depends(require_admin)],
    file: UploadFile = File(...),
):
    name = file.filename or "upload"
    suffix = Path(name).suffix.lower()
    if suffix not in ALLOWED:
        raise HTTPException(status_code=400, detail="Only .txt and .pdf are allowed")
    mime = file.content_type or ("application/pdf" if suffix == ".pdf" else "text/plain")
    upload_root = Path(settings.upload_dir)
    upload_root.mkdir(parents=True, exist_ok=True)
    stored_name = f"{uuid4().hex}{suffix}"
    dest = upload_root / stored_name
    content = await file.read()
    dest.write_bytes(content)
    try:
        text = extract_text(dest, mime)
    except Exception as e:
        dest.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail=f"Could not read file: {e!s}") from e
    chunks = chunk_text(text)
    doc = Document(
        filename=name,
        storage_path=str(dest.resolve()),
        mime_type=mime,
        text_extracted=text if len(text) < 500_000 else text[:500_000],
        chunk_count=len(chunks),
        uploaded_by_id=admin.id,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    if chunks:
        embeddings = embed_texts(chunks)
        ids = [f"{doc.id}_{i}" for i in range(len(chunks))]
        metadatas = [{"document_id": doc.id, "chunk_index": i} for i in range(len(chunks))]
        upsert_chunks(
            ids=ids,
            embeddings=embeddings,
            documents=chunks,
            metadatas=metadatas,
        )
    log_activity(
        db,
        user_id=admin.id,
        action=ActivityAction.document_upload,
        meta={"document_id": doc.id, "filename": name, "chunks": len(chunks)},
    )
    db.commit()
    return doc
