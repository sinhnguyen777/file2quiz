-- Chạy trong Supabase SQL Editor. Cần bật Anonymous sign-ins (Authentication > Providers).
-- Dữ liệu tự xóa sau 7 ngày (pg_cron). Không có policy đọc công khai: link chia sẻ đi qua get_quiz_by_token.

create table if not exists quizzes (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  share_token text not null unique,
  title text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days'
);

create table if not exists attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references quizzes(id) on delete cascade,
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  picked jsonb not null,
  score int,
  wrong int[],
  duration_sec int,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days'
);

create index if not exists quizzes_expires_idx on quizzes (expires_at);
create index if not exists attempts_quiz_idx on attempts (quiz_id);

alter table quizzes enable row level security;
alter table attempts enable row level security;

create policy "quizzes: owner all" on quizzes
  for all using (owner = auth.uid() and expires_at > now()) with check (owner = auth.uid());
create policy "attempts: owner all" on attempts
  for all using (owner = auth.uid() and expires_at > now()) with check (owner = auth.uid());

grant select, insert, update, delete on quizzes, attempts to authenticated;

-- Đọc đề qua link chia sẻ: chỉ trả về đúng 1 đề khi biết token, và chưa hết hạn.
create or replace function get_quiz_by_token(token text)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object('data', data, 'expires_at', expires_at)
  from quizzes
  where share_token = token and expires_at > now()
$$;
revoke all on function get_quiz_by_token(text) from public;
grant execute on function get_quiz_by_token(text) to anon, authenticated;

-- Xóa bản ghi hết hạn mỗi ngày lúc 03:00 UTC.
create extension if not exists pg_cron;
select cron.schedule('purge-expired-quizzes', '0 3 * * *',
  $$delete from quizzes where expires_at < now(); delete from attempts where expires_at < now();$$);
