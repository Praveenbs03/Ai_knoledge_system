## Backend README (FastAPI)

This backend implements the MVP requirements:
- JWT auth + RBAC (`admin`, `user`)
- MySQL relational schema with PK/FK constraints
- Document upload (`.txt`; `.pdf` optional)
- Embedding-based semantic search (local `sentence-transformers` -> embeddings -> **Chroma**)
- Tasks (admin create/assign; users complete)
- Activity logging + admin analytics

### Code layout
- `app/main.py`: FastAPI app + router includes + startup (creates tables + seeds demo users)
- `app/models/`: SQLAlchemy ORM models
- `app/routers/`: API endpoints (`/auth`, `/tasks`, `/documents`, `/search`, `/analytics`, `/users`)
- `app/services/`: embeddings, chunking, pdf/text extraction, Chroma vector store, activity logging
- `app/core/`: JWT helpers and RBAC dependencies
- `app/schemas/`: request/response models for API

### Important runtime folders (do not commit)
- `backend/data/`
  - uploads
  - Chroma persistent store under `backend/data/chroma`

### Database schema (minimum tables)
Minimum tables created from ORM on startup:
- `roles`
- `users` (FK -> `roles.id`)
- `tasks` (FK -> `users.id` for assignee/creator; optional FK -> `documents.id`)
- `documents` (FK -> `users.id`)
- `activity_logs` (FK -> `users.id`, nullable; JSON `meta`)

### Search flow (Core AI requirement)
1. Admin uploads a file
2. Backend extracts text (`.txt` directly; `.pdf` via `pypdf`)
3. Backend chunks text (`chunking.py`)
4. Backend embeds each chunk with `sentence-transformers` (`embeddings.py`)
5. Backend stores embeddings + chunk text in Chroma (`vector_store.py`)
6. User searches:
   - query text -> embedding -> Chroma top-k -> returned chunk text

### Analytics (Admin)
`GET /analytics` returns:
- total tasks
- pending vs completed
- most searched queries (aggregated from `activity_logs.meta.query`)
- total searches

### Smoke test without MySQL (dev only)
If you cannot run MySQL, you can set `USE_SQLITE_DEV=true` in `backend/.env` to start the server using a local SQLite DB.
For evaluation, you must use **MySQL**.

