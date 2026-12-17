import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";

// Server side of the login system (Neon Auth). Users and sessions live in the
// neon_auth schema of the team's database. Secrets come only from the environment.
export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
});

/** The signed-in user's id, or null */
export async function currentUserId(): Promise<string | null> {
  try {
    const { data } = await auth.getSession();
    return data?.user?.id ?? null;
  } catch {
    return null;
  }
}
