create table if not exists bouquets (
  id uuid primary key default gen_random_uuid(),
  recipient text not null default 'Annem',
  reason text not null,
  description text not null,
  flowers text[] not null,
  style text not null,
  image_url text not null,
  created_at timestamptz not null default now()
);

alter table bouquets enable row level security;

create policy "public can insert bouquets"
  on bouquets for insert
  to anon
  with check (true);

create policy "public can read bouquets"
  on bouquets for select
  to anon
  using (true);
