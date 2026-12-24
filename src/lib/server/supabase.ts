/**
 * Minimal Supabase REST client (PostgREST) using the service role key.
 * Server-only: the key never reaches the client bundle. Kept tiny on purpose, so it is easy to explain.
 */

export function supabaseConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

async function request(path: string, init: RequestInit): Promise<Response> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase is not configured");
  const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`Supabase ${path} failed with ${res.status}`);
  return res;
}

/** Call a Postgres function. */
export async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const res = await request(`rpc/${fn}`, { method: "POST", body: JSON.stringify(args) });
  return (await res.json()) as T;
}

/** Insert one row and return it. */
export async function insertRow<T>(table: string, row: Record<string, unknown>): Promise<T> {
  const res = await request(table, {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(row),
  });
  const rows = (await res.json()) as T[];
  return rows[0];
}

export async function updateRows(table: string, filter: string, patch: Record<string, unknown>): Promise<void> {
  await request(`${table}?${filter}`, { method: "PATCH", body: JSON.stringify(patch) });
}

export async function selectRows<T>(table: string, query: string): Promise<T[]> {
  const res = await request(`${table}?${query}`, { method: "GET" });
  return (await res.json()) as T[];
}
