import { currentUserId } from "@/lib/auth/server";
import { isDbConfigured, sql } from "@/lib/db";
import { roleOf } from "@/lib/server/role";

// GET /api/user-data  – the signed-in user's saved data (or null) and their role
// PUT /api/user-data  – save it. Body: { data: {...} }
// Each user can read and write only their own row.

const MAX_BYTES = 900_000;

export async function GET() {
  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "not signed in" }, { status: 401 });
  if (!isDbConfigured) return Response.json({ error: "database not configured" }, { status: 503 });
  try {
    const rows = await sql`select data, updated_at from user_data where user_id = ${userId}`;
    return Response.json({ data: rows[0]?.data ?? null, updatedAt: rows[0]?.updated_at ?? null, role: await roleOf(userId) });
  } catch {
    return Response.json({ error: "database unavailable" }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "not signed in" }, { status: 401 });
  if (!isDbConfigured) return Response.json({ error: "database not configured" }, { status: 503 });
  const text = await request.text();
  if (text.length > MAX_BYTES) return Response.json({ error: "too large" }, { status: 413 });
  let data: unknown;
  try {
    data = (JSON.parse(text) as { data?: unknown }).data;
  } catch {
    return Response.json({ error: "bad json" }, { status: 400 });
  }
  if (!data || typeof data !== "object" || (data as { version?: unknown }).version !== 1) {
    return Response.json({ error: "bad data" }, { status: 400 });
  }
  try {
    await sql`
      insert into user_data (user_id, data, updated_at)
      values (${userId}, ${JSON.stringify(data)}::jsonb, now())
      on conflict (user_id) do update set data = excluded.data, updated_at = now()`;
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "database unavailable" }, { status: 503 });
  }
}
