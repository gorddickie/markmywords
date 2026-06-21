-- Run this in your Supabase SQL editor to create the predictions table

create table predictions (
  id          uuid primary key default gen_random_uuid(),
  author      text not null,
  prediction  text not null,
  verdict     text not null default 'pending' check (verdict in ('pending', 'correct', 'wrong')),
  created_at  timestamptz not null default now()
);

-- Allow public read/write (no auth)
alter table predictions enable row level security;

create policy "Public read" on predictions for select using (true);
create policy "Public insert" on predictions for insert with check (true);
create policy "Public update verdict" on predictions for update using (true) with check (true);
