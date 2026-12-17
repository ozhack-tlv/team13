-- gmaster: per-user data (progress, profile, custom questions) for signed-in users
create table if not exists user_data (
  user_id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- gmaster: saved copy of the list of Bagrut exams (names + links) so that
-- the site does not have to ask Yoel Geva's site on every visit
create table if not exists exam_index (
  source text primary key,
  data jsonb not null,
  fetched_at timestamptz not null default now()
);
