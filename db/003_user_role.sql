-- Who is a teacher. A user without a row here is a student.
-- Rows are written only from the server side (scripts/set-role.mjs), never from the browser.
create table if not exists user_role (
  user_id text primary key,
  role text not null check (role in ('student', 'teacher')),
  updated_at timestamptz not null default now()
);
