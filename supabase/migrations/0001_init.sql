-- Wichtel: Grundschema. Kein direkter Tabellenzugriff für anon/authenticated (RLS ohne Policies);
-- alles läuft über SECURITY DEFINER-Funktionen in 0002_rpc.sql.

create extension if not exists pgcrypto with schema extensions;

create table public.families (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null check (char_length(name) between 1 and 60),
  budget_cents integer check (budget_cents is null or budget_cents between 0 and 10000000),
  exchange_date date,
  draw_status text not null default 'open' check (draw_status in ('open', 'drawn')),
  created_at timestamptz not null default now()
);

create table public.members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  pin_hash text not null,
  is_admin boolean not null default false,
  color text not null,
  avatar_path text,
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now()
);
create unique index members_family_name_uq on public.members (family_id, lower(name));
create index members_family_idx on public.members (family_id);

create table public.sessions (
  token_hash text primary key,
  member_id uuid not null references public.members (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '180 days'
);
create index sessions_member_idx on public.sessions (member_id);

create table public.wishes (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  price_cents integer check (price_cents is null or price_cents between 0 and 100000000),
  url text check (url is null or (char_length(url) <= 2000 and url ~* '^https?://')),
  note text check (note is null or char_length(note) <= 500),
  image_url text check (image_url is null or (char_length(image_url) <= 2000 and image_url ~* '^https?://')),
  priority smallint not null default 2 check (priority between 1 and 3),
  created_at timestamptz not null default now()
);
create index wishes_member_idx on public.wishes (member_id);

create table public.reservations (
  wish_id uuid primary key references public.wishes (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index reservations_member_idx on public.reservations (member_id);

-- Ausschluss-Paare, symmetrisch gemeint, gespeichert mit a < b
create table public.exclusions (
  family_id uuid not null references public.families (id) on delete cascade,
  a uuid not null references public.members (id) on delete cascade,
  b uuid not null references public.members (id) on delete cascade,
  primary key (a, b),
  check (a < b)
);
create index exclusions_family_idx on public.exclusions (family_id);
create index exclusions_b_idx on public.exclusions (b);

create table public.assignments (
  giver_id uuid primary key references public.members (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  receiver_id uuid not null references public.members (id) on delete cascade
);
create index assignments_family_idx on public.assignments (family_id);
create index assignments_receiver_idx on public.assignments (receiver_id);

create table public.avatar_jobs (
  id bigint generated always as identity primary key,
  member_id uuid not null references public.members (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index avatar_jobs_member_idx on public.avatar_jobs (member_id, created_at);

alter table public.families enable row level security;
alter table public.members enable row level security;
alter table public.sessions enable row level security;
alter table public.wishes enable row level security;
alter table public.reservations enable row level security;
alter table public.exclusions enable row level security;
alter table public.assignments enable row level security;
alter table public.avatar_jobs enable row level security;

-- Avatare: öffentlich lesbar (Pfad enthält zufällige UUIDs), schreiben nur per Service-Role (Edge Function)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/png', 'image/webp'])
on conflict (id) do nothing;
