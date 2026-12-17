import "server-only";
import { isDbConfigured, sql } from "@/lib/db";

export type Role = "student" | "teacher";

/** The user's role as saved in the database. Anyone without a row is a student. */
export async function roleOf(userId: string): Promise<Role> {
  if (!isDbConfigured) return "student";
  try {
    const rows = await sql`select role from user_role where user_id = ${userId}`;
    return rows[0]?.role === "teacher" ? "teacher" : "student";
  } catch {
    return "student";
  }
}
