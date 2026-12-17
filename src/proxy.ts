import { auth } from "@/lib/auth/server";

// Signed-out visitors can only see the public landing page ("/").
// Every screen of the app is sent back to it before anything is rendered.
// (/assignment is checked in the browser instead, so a shared assignment link survives the login.)
export default auth.middleware({ loginUrl: "/", publicRoutes: ["/"] });

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/schedule/:path*",
    "/archive/:path*",
    "/space/:path*",
    "/studio/:path*",
    "/practice/:path*",
    "/bank/:path*",
    "/workspace/:path*",
    "/simulation/:path*",
    "/mastery/:path*",
    "/study/:path*",
    "/teacher/:path*",
  ],
};
