import { useCallback, useEffect, useState } from "react";
import { api, getToken, setToken } from "./api";

type Me = { id: number; email: string; full_name: string; role: string };

type Tab = "search" | "tasks" | "documents" | "assign" | "analytics";

export default function App() {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [tab, setTab] = useState<Tab>("search");

  const refreshMe = useCallback(async () => {
    if (!getToken()) {
      setMe(null);
      setLoading(false);
      return;
    }
    try {
      const u = await api.me();
      setMe(u);
      setAuthError("");
    } catch {
      setToken(null);
      setMe(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  if (loading) {
    return (
      <div className="layout">
        <p className="muted">Loading…</p>
      </div>
    );
  }

  if (!me) {
    return <Login onSuccess={refreshMe} error={authError} setError={setAuthError} />;
  }

  const isAdmin = me.role === "admin";

  return (
    <div className="layout">
      <header className="header">
        <div className="brand">Knowledge Base MVP</div>
        <div className="user-pill">
          <span>
            {me.full_name} · {me.email}
          </span>
          <span className={`badge ${isAdmin ? "admin" : ""}`}>{me.role}</span>
          <button
            type="button"
            className="btn secondary small"
            onClick={() => {
              setToken(null);
              setMe(null);
            }}
          >
            Log out
          </button>
        </div>
      </header>

      <nav className="tabs">
        <button type="button" className={`tab ${tab === "search" ? "active" : ""}`} onClick={() => setTab("search")}>
          AI search
        </button>
        <button type="button" className={`tab ${tab === "tasks" ? "active" : ""}`} onClick={() => setTab("tasks")}>
          Tasks
        </button>
        {isAdmin && (
          <>
            <button
              type="button"
              className={`tab ${tab === "documents" ? "active" : ""}`}
              onClick={() => setTab("documents")}
            >
              Documents
            </button>
            <button
              type="button"
              className={`tab ${tab === "assign" ? "active" : ""}`}
              onClick={() => setTab("assign")}
            >
              Assign tasks
            </button>
            <button
              type="button"
              className={`tab ${tab === "analytics" ? "active" : ""}`}
              onClick={() => setTab("analytics")}
            >
              Analytics
            </button>
          </>
        )}
      </nav>

      {tab === "search" && <SearchPanel />}
      {tab === "tasks" && <TasksPanel isAdmin={isAdmin} meId={me.id} />}
      {isAdmin && tab === "documents" && <DocumentsPanel />}
      {isAdmin && tab === "assign" && <AssignTaskPanel />}
      {isAdmin && tab === "analytics" && <AnalyticsPanel />}
    </div>
  );
}

function Login({
  onSuccess,
  error,
  setError,
}: {
  onSuccess: () => void;
  error: string;
  setError: (s: string) => void;
}) {
  const [email, setEmail] = useState("admin@example.com");
  const [password, setPassword] = useState("admin123");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const { access_token } = await api.login(email, password);
      setToken(access_token);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    }
  }

  return (
    <div className="layout">
      <div className="card login-card">
        <h1>Sign in</h1>
        <p className="login-hint">
          Demo: admin@example.com / admin123 · user@example.com / user123 (after DB seed).
        </p>
        <form onSubmit={submit}>
          <div className="form-row">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
            />
          </div>
          <div className="form-row">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>
          {error ? <div className="error">{error}</div> : null}
          <button type="submit" className="btn">
            Continue
          </button>
        </form>
      </div>
    </div>
  );
}

function SearchPanel() {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [results, setResults] = useState<
    { document_id: number; filename: string | null; chunk: string; distance: number | null }[]
  >([]);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    setBusy(true);
    setErr("");
    try {
      const res = await api.search(q.trim(), 8);
      setResults(res.results);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Search failed");
      setResults([]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h2>Semantic search</h2>
      <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginTop: "-0.5rem" }}>
        Embeddings are computed locally; results come from your uploaded knowledge base.
      </p>
      <form onSubmit={run}>
        <div className="form-row">
          <label htmlFor="q">Question or keywords</label>
          <input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. What is the refund policy?" />
        </div>
        <button type="submit" className="btn" disabled={busy}>
          {busy ? "Searching…" : "Search"}
        </button>
      </form>
      {err ? <div className="error">{err}</div> : null}
      <div className="search-results" style={{ marginTop: "1.25rem" }}>
        {results.map((r, i) => (
          <div key={`${r.document_id}-${i}`} className="hit">
            <div className="hit-meta">
              Doc #{r.document_id}
              {r.filename ? ` · ${r.filename}` : ""}
              {r.distance != null ? ` · distance ${r.distance.toFixed(4)}` : ""}
            </div>
            <div>{r.chunk}</div>
          </div>
        ))}
        {!busy && results.length === 0 && q ? <p style={{ color: "var(--muted)" }}>No chunks indexed yet — upload documents as admin.</p> : null}
      </div>
    </div>
  );
}

function TasksPanel({ isAdmin, meId }: { isAdmin: boolean; meId: number }) {
  const [status, setStatus] = useState<string>("");
  const [assignee, setAssignee] = useState<string>("");
  const [tasks, setTasks] = useState<Awaited<ReturnType<typeof api.tasks>>>([]);
  const [err, setErr] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  async function load() {
    setErr("");
    try {
      const data = await api.tasks({
        status: status || undefined,
        assigned_to: assignee ? Number(assignee) : undefined,
      });
      setTasks(data);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Failed to load tasks");
    }
  }

  useEffect(() => {
    void load();
  }, [status, assignee, isAdmin]);

  return (
    <div className="card">
      <h2>Tasks</h2>
      <div className="filters">
        <div className="form-row">
          <label htmlFor="st">Status</label>
          <select id="st" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
          </select>
        </div>
        {isAdmin ? (
          <div className="form-row">
            <label htmlFor="as">Assigned user id</label>
            <input
              id="as"
              type="text"
              inputMode="numeric"
              placeholder="e.g. 2"
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
            />
          </div>
        ) : null}
        <button type="button" className="btn secondary small" onClick={() => void load()}>
          Refresh
        </button>
      </div>
      {err ? <div className="error">{err}</div> : null}
      <ul className="task-list">
        {tasks.map((t) => (
          <li key={t.id}>
            <div>
              <strong>{t.title}</strong>
              <div style={{ fontSize: "0.85rem", color: "var(--muted)", marginTop: "0.25rem" }}>
                {t.description || "—"} · assignee #{t.assigned_to_id}
                {t.document_id ? ` · doc #${t.document_id}` : ""}
              </div>
            </div>
            <div>
              <span className="badge">{t.status}</span>
              {!isAdmin && t.status === "pending" && t.assigned_to_id === meId ? (
                <button
                  type="button"
                  className="btn small"
                  style={{ marginLeft: "0.5rem" }}
                  disabled={busyId === t.id}
                  onClick={async () => {
                    setBusyId(t.id);
                    try {
                      await api.completeTask(t.id);
                      await load();
                    } catch (ex) {
                      setErr(ex instanceof Error ? ex.message : "Update failed");
                    } finally {
                      setBusyId(null);
                    }
                  }}
                >
                  Mark completed
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      {tasks.length === 0 ? <p style={{ color: "var(--muted)" }}>No tasks match.</p> : null}
    </div>
  );
}

function DocumentsPanel() {
  const [list, setList] = useState<Awaited<ReturnType<typeof api.documents>>>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setList(await api.documents());
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Failed to load");
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setBusy(true);
    setErr("");
    try {
      await api.uploadDocument(f);
      await load();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h2>Documents</h2>
      <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginTop: "-0.5rem" }}>
        Upload .txt or .pdf. Text is chunked, embedded, and stored in Chroma for search.
      </p>
      <div className="form-row">
        <label htmlFor="file">Upload</label>
        <input id="file" type="file" accept=".txt,.pdf,application/pdf,text/plain" disabled={busy} onChange={onFile} />
      </div>
      {err ? <div className="error">{err}</div> : null}
      <ul className="task-list" style={{ marginTop: "1rem" }}>
        {list.map((d) => (
          <li key={d.id} style={{ flexDirection: "column", alignItems: "stretch" }}>
            <div>
              <strong>{d.filename}</strong>
              <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
                #{d.id} · {d.chunk_count} chunks · {d.mime_type}
              </div>
            </div>
            {d.text_preview ? (
              <div style={{ fontSize: "0.85rem", marginTop: "0.5rem", color: "var(--muted)" }}>{d.text_preview}…</div>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function AssignTaskPanel() {
  const [users, setUsers] = useState<Awaited<ReturnType<typeof api.users>>>([]);
  const [docs, setDocs] = useState<Awaited<ReturnType<typeof api.documents>>>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignTo, setAssignTo] = useState("");
  const [docId, setDocId] = useState<string>("");
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");

  useEffect(() => {
    void (async () => {
      try {
        const [u, d] = await Promise.all([api.users(), api.documents()]);
        setUsers(u);
        setDocs(d);
        const regular = u.find((x) => x.role === "user");
        if (regular) setAssignTo(String(regular.id));
      } catch {
        /* handled on submit */
      }
    })();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setOk("");
    try {
      await api.createTask({
        title,
        description: description || undefined,
        assigned_to_id: Number(assignTo),
        document_id: docId ? Number(docId) : null,
      });
      setOk("Task created.");
      setTitle("");
      setDescription("");
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Failed");
    }
  }

  return (
    <div className="card">
      <h2>Create & assign task</h2>
      <form onSubmit={submit}>
        <div className="form-row">
          <label htmlFor="title">Title</label>
          <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </div>
        <div className="form-row">
          <label htmlFor="desc">Description</label>
          <textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="form-row">
          <label htmlFor="user">Assign to</label>
          <select id="user" value={assignTo} onChange={(e) => setAssignTo(e.target.value)} required>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.full_name} ({u.email}) · {u.role}
              </option>
            ))}
          </select>
        </div>
        <div className="form-row">
          <label htmlFor="doc">Related document (optional)</label>
          <select id="doc" value={docId} onChange={(e) => setDocId(e.target.value)}>
            <option value="">— none —</option>
            {docs.map((d) => (
              <option key={d.id} value={d.id}>
                {d.filename} (#{d.id})
              </option>
            ))}
          </select>
        </div>
        {err ? <div className="error">{err}</div> : null}
        {ok ? <p style={{ color: "var(--success)" }}>{ok}</p> : null}
        <button type="submit" className="btn">
          Create task
        </button>
      </form>
    </div>
  );
}

function AnalyticsPanel() {
  const [data, setData] = useState<Awaited<ReturnType<typeof api.analytics>> | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    void (async () => {
      try {
        setData(await api.analytics());
      } catch (ex) {
        setErr(ex instanceof Error ? ex.message : "Failed");
      }
    })();
  }, []);

  if (err) return <div className="error">{err}</div>;
  if (!data) return <p>Loading analytics…</p>;

  return (
    <div className="card">
      <h2>Analytics</h2>
      <div className="grid-3">
        <div className="stat">
          <strong>{data.total_tasks}</strong>
          <span>Total tasks</span>
        </div>
        <div className="stat">
          <strong style={{ color: "var(--warn)" }}>{data.pending_tasks}</strong>
          <span>Pending</span>
        </div>
        <div className="stat">
          <strong style={{ color: "var(--success)" }}>{data.completed_tasks}</strong>
          <span>Completed</span>
        </div>
        <div className="stat">
          <strong>{data.total_searches}</strong>
          <span>Search requests logged</span>
        </div>
      </div>
      <h3 style={{ fontSize: "0.95rem", marginTop: "1.5rem" }}>Most searched queries</h3>
      {data.top_searches.length === 0 ? (
        <p style={{ color: "var(--muted)" }}>No searches yet.</p>
      ) : (
        <ol className="top-queries">
          {data.top_searches.map((t) => (
            <li key={t.query}>
              <strong>{t.query}</strong> — {t.count}×
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
