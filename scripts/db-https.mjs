// Same job as `npm run db`, but over HTTPS (port 443) instead of the Postgres port (5432).
// For networks that block port 5432 (for example school Wi-Fi): node scripts/db-https.mjs
import { readdirSync, readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
import { requireDatabaseUrl } from "./env.mjs";

const sql = neon(requireDatabaseUrl());

await sql.query(`create table if not exists _migrations (
  name text primary key,
  applied_at timestamptz not null default now()
)`);
const applied = new Set((await sql.query("select name from _migrations")).map((row) => row.name));

// plain statements separated by ";" (no functions / dollar-quoted blocks)
const statements = (text) =>
  text
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);

let count = 0;
for (const file of readdirSync("db").filter((f) => f.endsWith(".sql")).sort()) {
  if (applied.has(file)) continue;
  process.stdout.write(`> ${file} ... `);
  try {
    await sql.transaction([
      ...statements(readFileSync(`db/${file}`, "utf8")).map((s) => sql.query(s)),
      sql.query("insert into _migrations (name) values ($1)", [file]),
    ]);
    console.log("ok");
    count++;
  } catch (error) {
    console.log("FAILED");
    console.error(`db/${file}: ${error.message}`);
    process.exitCode = 1;
    break;
  }
}
if (!process.exitCode) console.log(count ? `database updated (${count} files)` : "database is up to date");
const tables = await sql.query("select table_name from information_schema.tables where table_schema = 'public' order by 1");
console.log("tables:", tables.map((t) => t.table_name).join(", "));
