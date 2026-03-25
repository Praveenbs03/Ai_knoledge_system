const TOKEN_KEY = "kb_mvp_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(t: string | null) {
  if (t) localStorage.setItem(TOKEN_KEY, t);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(path, { ...init, headers });
  if (!res.ok) {
    const text = await res.text();
    let detail = text;
    try {
      const j = JSON.parse(text);
      detail = j.detail ?? text;
      if (Array.isArray(detail)) detail = detail.map((d) => d.msg ?? d).join(", ");
    } catch {
      /* keep text */
    }
    throw new Error(typeof detail === "string" ? detail : res.statusText);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ access_token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  me: () =>
    request<{ id: number; email: string; full_name: string; role: string }>("/auth/me"),
  users: () => request<{ id: number; email: string; full_name: string; role: string }[]>("/users"),
  tasks: (q?: { status?: string; assigned_to?: number }) => {
    const p = new URLSearchParams();
    if (q?.status) p.set("status", q.status);
    if (q?.assigned_to != null) p.set("assigned_to", String(q.assigned_to));
    const s = p.toString();
    return request<
      {
        id: number;
        title: string;
        description: string | null;
        status: string;
        assigned_to_id: number;
        created_by_id: number;
        document_id: number | null;
      }[]
    >(`/tasks${s ? `?${s}` : ""}`);
  },
  createTask: (body: {
    title: string;
    description?: string;
    assigned_to_id: number;
    document_id?: number | null;
  }) =>
    request("/tasks", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  completeTask: (id: number) =>
    request(`/tasks/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "completed" }),
    }),
  documents: () =>
    request<
      {
        id: number;
        filename: string;
        mime_type: string;
        chunk_count: number;
        uploaded_by_id: number;
        text_preview: string | null;
      }[]
    >("/documents"),
  uploadDocument: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return request("/documents", { method: "POST", body: fd });
  },
  search: (query: string, top_k = 8) =>
    request<{
      query: string;
      results: { document_id: number; filename: string | null; chunk: string; distance: number | null }[];
    }>("/search", {
      method: "POST",
      body: JSON.stringify({ query, top_k }),
    }),
  analytics: () =>
    request<{
      total_tasks: number;
      pending_tasks: number;
      completed_tasks: number;
      top_searches: { query: string; count: number }[];
      total_searches: number;
    }>("/analytics"),
};
