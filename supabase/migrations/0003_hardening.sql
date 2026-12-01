-- 0003: Härtung nach Sicherheitsreview (Repo und Anon-Key sind öffentlich, jeder kann alle RPCs aufrufen).

-- ───────────── Globale Bremse für anonyme Endpunkte ─────────────
create table public.rate_events (
  id bigint generated always as identity primary key,
  kind text not null,
  created_at timestamptz not null default now()
);
create index rate_events_kind_idx on public.rate_events (kind, created_at);
alter table public.rate_events enable row level security;

create or replace function app.rate_check(p_kind text, p_window interval, p_max int) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  delete from public.rate_events where created_at < now() - interval '2 days';
  if (select count(*) from public.rate_events where kind = p_kind and created_at > now() - p_window) >= p_max then
    raise exception 'rate_limited';
  end if;
  insert into public.rate_events (kind) values (p_kind);
end $$;
revoke all on function app.rate_check(text, interval, int) from public, anon, authenticated;

-- ───────────── Familien-Code: 10 statt 6 Zufallszeichen (~53 Bit), Familien anlegen/beitreten begrenzen ─────────────
create or replace function public.create_family(p_family_name text, p_member_name text, p_pin text,
  p_budget_cents int default null, p_exchange_date date default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  words constant text[] := array['tanne','zimt','schnee','keks','stern','glocke','kerze','mistel',
                                 'nuss','punsch','rentier','zapfen','flocke','apfel','mandel','vanille'];
  f public.families; m public.members; s text;
begin
  perform app.check_pin(p_pin);
  perform app.rate_check('create_family', interval '1 hour', 20);
  perform app.rate_check('create_family_day', interval '1 day', 60);
  loop
    s := words[1 + floor(random() * array_length(words, 1))::int] || '-' || app.rand_code(10);
    exit when not exists (select 1 from public.families where slug = s);
  end loop;
  insert into public.families (slug, name, budget_cents, exchange_date)
  values (s, trim(p_family_name), p_budget_cents, p_exchange_date) returning * into f;
  insert into public.members (family_id, name, pin_hash, is_admin, color)
  values (f.id, trim(p_member_name), extensions.crypt(p_pin, extensions.gen_salt('bf')), true, app.next_color(f.id))
  returning * into m;
  return jsonb_build_object('slug', f.slug, 'member_id', m.id, 'token', app.new_session(m.id));
end $$;

create or replace function public.join_family(p_slug text, p_name text, p_pin text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare f public.families; m public.members;
begin
  perform app.check_pin(p_pin);
  select * into f from public.families where slug = lower(trim(p_slug));
  if not found then raise exception 'family_not_found'; end if;
  if f.draw_status = 'drawn' then raise exception 'already_drawn'; end if;
  if (select count(*) from public.members where family_id = f.id) >= 40 then raise exception 'family_full'; end if;
  if exists (select 1 from public.members where family_id = f.id and lower(name) = lower(trim(p_name))) then
    raise exception 'name_taken';
  end if;
  perform app.rate_check('join', interval '1 hour', 300);
  insert into public.members (family_id, name, pin_hash, color)
  values (f.id, trim(p_name), extensions.crypt(p_pin, extensions.gen_salt('bf')), app.next_color(f.id))
  returning * into m;
  return jsonb_build_object('member_id', m.id, 'token', app.new_session(m.id));
end $$;

-- ───────────── PIN-Sperre eskaliert: 15 min, 30 min, 1 h, 2 h, 4 h, 6 h (Admin-Reset hebt sie auf) ─────────────
alter table public.members add column lock_count integer not null default 0;

create or replace function public.login(p_slug text, p_member_id uuid, p_pin text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare m public.members; lock_for interval;
begin
  select mem.* into m from public.members mem join public.families f on f.id = mem.family_id
  where f.slug = lower(trim(p_slug)) and mem.id = p_member_id for update of mem;
  if not found then return jsonb_build_object('error', 'member_not_found'); end if;
  if m.locked_until is not null and m.locked_until > now() then
    return jsonb_build_object('error', 'locked', 'until', m.locked_until);
  end if;
  if p_pin is null or m.pin_hash <> extensions.crypt(p_pin, m.pin_hash) then
    if m.failed_attempts + 1 >= 5 then
      lock_for := least(interval '15 minutes' * power(2, least(m.lock_count, 5)), interval '6 hours');
      update public.members set failed_attempts = 0, lock_count = lock_count + 1, locked_until = now() + lock_for
      where id = m.id;
      return jsonb_build_object('error', 'locked', 'until', now() + lock_for);
    end if;
    update public.members set failed_attempts = failed_attempts + 1 where id = m.id;
    return jsonb_build_object('error', 'wrong_pin', 'attempts_left', 4 - m.failed_attempts);
  end if;
  update public.members set failed_attempts = 0, lock_count = 0, locked_until = null where id = m.id;
  return jsonb_build_object('member_id', m.id, 'token', app.new_session(m.id));
end $$;

create or replace function public.admin_reset_pin(p_token text, p_member_id uuid, p_pin text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me public.members := app.require_admin(p_token);
begin
  perform app.check_pin(p_pin);
  update public.members set pin_hash = extensions.crypt(p_pin, extensions.gen_salt('bf')),
    failed_attempts = 0, lock_count = 0, locked_until = null
  where id = p_member_id and family_id = me.family_id;
  if not found then raise exception 'member_not_found'; end if;
  delete from public.sessions where member_id = p_member_id;
end $$;

-- ───────────── Höchstens 10 Sitzungen pro Person ─────────────
create or replace function app.new_session(p_member uuid) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare t text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  delete from public.sessions where expires_at < now();
  delete from public.sessions where token_hash in (
    select token_hash from public.sessions where member_id = p_member order by expires_at desc offset 9);
  insert into public.sessions (token_hash, member_id) values (app.hash_token(t), p_member);
  return t;
end $$;

-- ───────────── Wunschbild nur über https ─────────────
alter table public.wishes drop constraint if exists wishes_image_url_check;
alter table public.wishes add constraint wishes_image_url_check
  check (image_url is null or (char_length(image_url) <= 2000 and image_url ~* '^https://'));

-- ───────────── Avatar-Kostenbremse: je Person 6/Tag, je Familie 30/Tag, insgesamt 150/Tag ─────────────
create or replace function public.avatar_begin(p_token text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me public.members := app.auth(p_token);
begin
  if (select count(*) from public.avatar_jobs where member_id = me.id and created_at > now() - interval '1 day') >= 6
     or (select count(*) from public.avatar_jobs j join public.members m on m.id = j.member_id
         where m.family_id = me.family_id and j.created_at > now() - interval '1 day') >= 30 then
    raise exception 'avatar_limit';
  end if;
  perform app.rate_check('avatar', interval '1 day', 150);
  insert into public.avatar_jobs (member_id) values (me.id);
  return jsonb_build_object('member_id', me.id, 'family_id', me.family_id, 'color', me.color);
end $$;

-- Fehlgeschlagene Erzeugung zählt nicht
create or replace function public.avatar_abort(p_member_id uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  delete from public.avatar_jobs where id = (
    select id from public.avatar_jobs where member_id = p_member_id order by created_at desc limit 1);
  delete from public.rate_events where id = (
    select id from public.rate_events where kind = 'avatar' order by created_at desc limit 1);
end $$;

-- link-preview nur noch mit gültiger Sitzung und begrenzt
create or replace function public.preview_begin(p_token text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me public.members := app.auth(p_token);
begin
  perform app.rate_check('preview:' || me.id::text, interval '1 hour', 60);
  perform app.rate_check('preview', interval '1 hour', 600);
end $$;

revoke all on function public.avatar_abort(uuid), public.preview_begin(text) from public, anon, authenticated;
grant execute on function public.avatar_abort(uuid), public.preview_begin(text) to service_role;
