import { redirect } from "next/navigation";
import { Suspense } from "react";
import { currentUserId } from "@/lib/auth/server";
import { roleOf } from "@/lib/server/role";

export const metadata = { title: "כלי מורים · ממוקד" };

// Teachers only: the role is checked on the server, against the database.
async function TeacherOnly() {
  const userId = await currentUserId();
  if (!userId) redirect("/");
  if ((await roleOf(userId)) !== "teacher") redirect("/dashboard");
  return null;
}

// The screen itself is rendered by the shared shell in ../layout.tsx
export default function Page() {
  return (
    <Suspense fallback={null}>
      <TeacherOnly />
    </Suspense>
  );
}
