from __future__ import annotations

import chromadb
from chromadb.config import Settings

from app.config import settings


def get_client() -> chromadb.PersistentClient:
    return chromadb.PersistentClient(
        path=settings.chroma_persist_dir,
        settings=Settings(anonymized_telemetry=False),
    )


def get_collection():
    client = get_client()
    return client.get_or_create_collection(
        name="document_chunks",
        metadata={"hnsw:space": "cosine"},
    )


def upsert_chunks(
    ids: list[str],
    embeddings: list[list[float]],
    documents: list[str],
    metadatas: list[dict],
) -> None:
    col = get_collection()
    col.upsert(ids=ids, embeddings=embeddings, documents=documents, metadatas=metadatas)


def delete_document_chunks(document_id: int) -> None:
    col = get_collection()
    existing = col.get(where={"document_id": document_id})
    id_list = existing.get("ids") or []
    if id_list:
        col.delete(ids=id_list)


def query_chunks(query_embedding: list[float], top_k: int = 8) -> dict:
    col = get_collection()
    return col.query(query_embeddings=[query_embedding], n_results=top_k)
