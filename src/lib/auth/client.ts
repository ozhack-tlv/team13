"use client";

import { createAuthClient } from "@neon/auth/next";

// Browser side of the login system: sign up, sign in (email or Google), sign out.
export const authClient = createAuthClient();
