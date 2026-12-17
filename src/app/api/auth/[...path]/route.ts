import { auth } from "@/lib/auth/server";

// All login requests from the browser go through here to Neon Auth.
export const { GET, POST, PUT, DELETE, PATCH } = auth.handler();
