// Makes an existing account a teacher (or a student again):
//   node scripts/set-role.mjs <email> teacher
//   node scripts/set-role.mjs <email> student
// Works over HTTPS, like scripts/db-https.mjs.
import { neon } from "@neondatabase/serverless";
import { requireDatabaseUrl } from "./env.mjs";

const [email, role] = process.argv.slice(2);
if (!email || !["student", "teacher"].includes(role)) {
  console.error("usage: node scripts/set-role.mjs <email> <student|teacher>");
  process.exit(1);
}

const sql = neon(requireDatabaseUrl());
const users = await sql.query('select id from neon_auth."user" where lower(email) = lower($1)', [email]);
if (users.length !== 1) {
  console.error("no account with this email (the user has to sign up first)");
  process.exit(1);
}
await sql.query(
  `insert into user_role (user_id, role, updated_at) values ($1, $2, now())
   on conflict (user_id) do update set role = excluded.role, updated_at = now()`,
  [users[0].id, role],
);
console.log(`ok: this account is now a ${role}`);
