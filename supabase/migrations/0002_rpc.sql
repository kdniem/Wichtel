-- Wichtel: API als SECURITY DEFINER-Funktionen. Hilfsfunktionen liegen im nicht exponierten Schema "app".
-- Fehler werden als Exception mit kurzem Code geworfen (z. B. 'invalid_session'), außer dort, wo ein
-- Zähler gespeichert werden muss (login), dann kommt {"error": "..."} zurück.

create schema if not exists app;
revoke all on schema app from public, anon, authenticated;

create or replace function app.hash_token(t text) returns text
language sql immutable set search_path = '' as
$$ select encode(extensions.digest(t, 'sha256'), 'hex') $$;

create or replace function app.rand_code(n int) returns text
language plpgsql volatile set search_path = '' as $$
declare
  alphabet constant text := 'abcdefghjkmnpqrstuvwxyz23456789';
  b bytea := extensions.gen_random_bytes(n);
  out text := '';
begin
  for i in 0 .. n - 1 loop
    out := out || substr(alphabet, (get_byte(b, i) % length(alphabet)) + 1, 1);
  end loop;
  return out;
end $$;

create or replace function app.new_session(p_member uuid) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare t text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  delete from public.sessions where expires_at < now();
  insert into public.sessions (token_hash, member_id) values (app.hash_token(t), p_member);
  return t;
end $$;

create or replace function app.auth(p_token text) returns public.members
language plpgsql stable security definer set search_path = '' as $$
declare m public.members;
begin
  select mem.* into m
  from public.sessions s join public.members mem on mem.id = s.member_id
  where s.token_hash = app.hash_token(coalesce(p_token, '')) and s.expires_at > now();
  if not found then raise exception 'invalid_session'; end if;
  return m;
end $$;

create or replace function app.require_admin(p_token text) returns public.members
language plpgsql stable security definer set search_path = '' as $$
declare m public.members := app.auth(p_token);
begin
  if not m.is_admin then raise exception 'not_admin'; end if;
  return m;
end $$;

create or replace function app.check_pin(p_pin text) returns void
language plpgsql immutable set search_path = '' as $$
begin
  if p_pin is null or p_pin !~ '^[0-9]{4}$' then raise exception 'invalid_pin_format'; end if;
end $$;

create or replace function app.next_color(p_family uuid) returns text
language sql stable security definer set search_path = '' as $$
  select (array['#3F7D6E','#D9654B','#E8B04B','#7FA7C9','#8A5A83','#9DBF8E','#C9846B','#5C6FA8','#B39B3E','#6FA39A'])
         [(select count(*) from public.members where family_id = p_family) % 10 + 1]
$$;

create or replace function app.member_json(m public.members) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', m.id, 'name', m.name, 'color', m.color,
    'avatar_path', m.avatar_path, 'is_admin', m.is_admin,
    'wish_count', (select count(*) from public.wishes w where w.member_id = m.id))
$$;

create or replace function app.family_json(f public.families) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', f.id, 'slug', f.slug, 'name', f.name, 'budget_cents', f.budget_cents,
    'exchange_date', f.exchange_date, 'draw_status', f.draw_status,
    'members', coalesce((select jsonb_agg(app.member_json(m) order by m.created_at)
                         from public.members m where m.family_id = f.id), '[]'::jsonb))
$$;

-- ───────────── öffentliche API ─────────────

create or replace function public.create_family(p_family_name text, p_member_name text, p_pin text,
  p_budget_cents int default null, p_exchange_date date default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  words constant text[] := array['tanne','zimt','schnee','keks','stern','glocke','kerze','mistel',
                                 'nuss','punsch','rentier','zapfen','flocke','apfel','mandel','vanille'];
  f public.families; m public.members; s text;
begin
  perform app.check_pin(p_pin);
  loop
    s := words[1 + floor(random() * array_length(words, 1))::int] || '-' || app.rand_code(6);
    exit when not exists (select 1 from public.families where slug = s);
  end loop;
  insert into public.families (slug, name, budget_cents, exchange_date)
  values (s, trim(p_family_name), p_budget_cents, p_exchange_date) returning * into f;
  insert into public.members (family_id, name, pin_hash, is_admin, color)
  values (f.id, trim(p_member_name), extensions.crypt(p_pin, extensions.gen_salt('bf')), true, app.next_color(f.id))
  returning * into m;
  return jsonb_build_object('slug', f.slug, 'member_id', m.id, 'token', app.new_session(m.id));
end $$;

create or replace function public.get_family_public(p_slug text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare f public.families;
begin
  select * into f from public.families where slug = lower(trim(p_slug));
  if not found then raise exception 'family_not_found'; end if;
  return app.family_json(f);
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
  insert into public.members (family_id, name, pin_hash, color)
  values (f.id, trim(p_name), extensions.crypt(p_pin, extensions.gen_salt('bf')), app.next_color(f.id))
  returning * into m;
  return jsonb_build_object('member_id', m.id, 'token', app.new_session(m.id));
end $$;

-- Gibt bei falscher PIN {"error": ...} zurück statt zu werfen, damit der Fehlversuch gespeichert bleibt.
create or replace function public.login(p_slug text, p_member_id uuid, p_pin text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare m public.members;
begin
  select mem.* into m from public.members mem join public.families f on f.id = mem.family_id
  where f.slug = lower(trim(p_slug)) and mem.id = p_member_id for update of mem;
  if not found then return jsonb_build_object('error', 'member_not_found'); end if;
  if m.locked_until is not null and m.locked_until > now() then
    return jsonb_build_object('error', 'locked', 'until', m.locked_until);
  end if;
  if p_pin is null or m.pin_hash <> extensions.crypt(p_pin, m.pin_hash) then
    if m.failed_attempts + 1 >= 5 then
      update public.members set failed_attempts = 0, locked_until = now() + interval '15 minutes' where id = m.id;
      return jsonb_build_object('error', 'locked', 'until', now() + interval '15 minutes');
    end if;
    update public.members set failed_attempts = failed_attempts + 1 where id = m.id;
    return jsonb_build_object('error', 'wrong_pin', 'attempts_left', 4 - m.failed_attempts);
  end if;
  update public.members set failed_attempts = 0, locked_until = null where id = m.id;
  return jsonb_build_object('member_id', m.id, 'token', app.new_session(m.id));
end $$;

create or replace function public.logout(p_token text) returns void
language sql volatile security definer set search_path = '' as $$
  delete from public.sessions where token_hash = app.hash_token(coalesce(p_token, ''))
$$;

-- Alles, was der Startscreen braucht
create or replace function public.get_overview(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me public.members := app.auth(p_token); f public.families; r jsonb;
begin
  select * into f from public.families where id = me.family_id;
  select app.member_json(rm) into r
  from public.assignments a join public.members rm on rm.id = a.receiver_id where a.giver_id = me.id;
  return jsonb_build_object(
    'family', app.family_json(f),
    'me', app.member_json(me),
    'receiver', r,
    'reserved_count', (select count(*) from public.reservations where member_id = me.id),
    'exclusions', case when me.is_admin then coalesce((select jsonb_agg(jsonb_build_array(a, b))
                    from public.exclusions where family_id = f.id), '[]'::jsonb) end);
end $$;

create or replace function public.list_wishes(p_token text, p_member_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me public.members := app.auth(p_token); own boolean := (p_member_id = me.id);
begin
  if not exists (select 1 from public.members where id = p_member_id and family_id = me.family_id) then
    raise exception 'member_not_found';
  end if;
  return coalesce((
    select jsonb_agg(
      jsonb_build_object('id', w.id, 'title', w.title, 'price_cents', w.price_cents, 'url', w.url,
        'note', w.note, 'image_url', w.image_url, 'priority', w.priority)
      || case when own then '{}'::jsonb else jsonb_build_object(
           'reserved', r.wish_id is not null,
           'reserved_by_me', coalesce(r.member_id = me.id, false)) end
      order by w.priority desc, w.created_at)
    from public.wishes w left join public.reservations r on r.wish_id = w.id
    where w.member_id = p_member_id), '[]'::jsonb);
end $$;

-- Was ich bei anderen reserviert habe (Einkaufsliste)
create or replace function public.list_my_reservations(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me public.members := app.auth(p_token);
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object('wish_id', w.id, 'title', w.title, 'price_cents', w.price_cents,
      'url', w.url, 'for_id', m.id, 'for_name', m.name, 'for_color', m.color) order by m.name, w.title)
    from public.reservations r join public.wishes w on w.id = r.wish_id join public.members m on m.id = w.member_id
    where r.member_id = me.id), '[]'::jsonb);
end $$;

create or replace function public.upsert_wish(p_token text, p_id uuid, p_title text, p_price_cents int,
  p_url text, p_note text, p_image_url text, p_priority int) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare me public.members := app.auth(p_token); wid uuid;
begin
  if p_id is null then
    if (select count(*) from public.wishes where member_id = me.id) >= 50 then raise exception 'too_many_wishes'; end if;
    insert into public.wishes (member_id, title, price_cents, url, note, image_url, priority)
    values (me.id, trim(p_title), p_price_cents, nullif(trim(p_url), ''), nullif(trim(p_note), ''),
            nullif(trim(p_image_url), ''), coalesce(p_priority, 2))
    returning id into wid;
  else
    update public.wishes set title = trim(p_title), price_cents = p_price_cents, url = nullif(trim(p_url), ''),
      note = nullif(trim(p_note), ''), image_url = nullif(trim(p_image_url), ''), priority = coalesce(p_priority, 2)
    where id = p_id and member_id = me.id returning id into wid;
    if wid is null then raise exception 'wish_not_found'; end if;
  end if;
  return wid;
end $$;

create or replace function public.delete_wish(p_token text, p_id uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me public.members := app.auth(p_token);
begin
  delete from public.wishes where id = p_id and member_id = me.id;
  if not found then raise exception 'wish_not_found'; end if;
end $$;

create or replace function public.toggle_reservation(p_token text, p_wish_id uuid) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare me public.members := app.auth(p_token); owner public.members; holder uuid;
begin
  select m.* into owner from public.wishes w join public.members m on m.id = w.member_id where w.id = p_wish_id;
  if not found or owner.family_id <> me.family_id then raise exception 'wish_not_found'; end if;
  if owner.id = me.id then raise exception 'own_wish'; end if;
  select member_id into holder from public.reservations where wish_id = p_wish_id for update;
  if holder is null then
    insert into public.reservations (wish_id, member_id) values (p_wish_id, me.id);
    return true;
  elsif holder = me.id then
    delete from public.reservations where wish_id = p_wish_id;
    return false;
  else
    raise exception 'already_reserved';
  end if;
end $$;

create or replace function public.update_family(p_token text, p_name text, p_budget_cents int, p_exchange_date date)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare me public.members := app.require_admin(p_token);
begin
  update public.families set name = trim(p_name), budget_cents = p_budget_cents, exchange_date = p_exchange_date
  where id = me.family_id;
end $$;

-- p_pairs: [[uuid, uuid], ...]
create or replace function public.set_exclusions(p_token text, p_pairs jsonb) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me public.members := app.require_admin(p_token); p jsonb; x uuid; y uuid;
begin
  if (select draw_status from public.families where id = me.family_id) = 'drawn' then raise exception 'already_drawn'; end if;
  delete from public.exclusions where family_id = me.family_id;
  for p in select * from jsonb_array_elements(coalesce(p_pairs, '[]'::jsonb)) loop
    x := (p ->> 0)::uuid; y := (p ->> 1)::uuid;
    if x = y then continue; end if;
    if (select count(*) from public.members where id in (x, y) and family_id = me.family_id) <> 2 then
      raise exception 'member_not_found';
    end if;
    insert into public.exclusions (family_id, a, b) values (me.family_id, least(x, y), greatest(x, y))
    on conflict do nothing;
  end loop;
end $$;

-- Zufällige Zuordnung ohne Selbstzuweisung und ohne ausgeschlossene Paare (Rejection Sampling mit Fisher-Yates).
create or replace function public.run_draw(p_token text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me public.members := app.require_admin(p_token);
  ids uuid[]; perm uuid[]; ex text[]; n int; j int; tmp uuid; ok boolean;
begin
  perform 1 from public.families where id = me.family_id for update;
  if (select draw_status from public.families where id = me.family_id) = 'drawn' then raise exception 'already_drawn'; end if;
  ids := array(select id from public.members where family_id = me.family_id order by created_at);
  n := coalesce(array_length(ids, 1), 0);
  if n < 3 then return jsonb_build_object('error', 'too_few_members'); end if;
  ex := array(select a::text || b::text from public.exclusions where family_id = me.family_id);
  for attempt in 1 .. 20000 loop
    perm := ids;
    for i in reverse n .. 2 loop
      j := 1 + floor(random() * i)::int;
      tmp := perm[i]; perm[i] := perm[j]; perm[j] := tmp;
    end loop;
    ok := true;
    for i in 1 .. n loop
      if perm[i] = ids[i]
         or (least(ids[i], perm[i])::text || greatest(ids[i], perm[i])::text) = any (ex) then
        ok := false; exit;
      end if;
    end loop;
    if ok then
      delete from public.assignments where family_id = me.family_id;
      insert into public.assignments (giver_id, family_id, receiver_id)
      select ids[i], me.family_id, perm[i] from generate_series(1, n) i;
      update public.families set draw_status = 'drawn' where id = me.family_id;
      return jsonb_build_object('ok', true);
    end if;
  end loop;
  return jsonb_build_object('error', 'no_valid_draw');
end $$;

create or replace function public.reset_draw(p_token text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me public.members := app.require_admin(p_token);
begin
  delete from public.assignments where family_id = me.family_id;
  update public.families set draw_status = 'open' where id = me.family_id;
end $$;

create or replace function public.admin_reset_pin(p_token text, p_member_id uuid, p_pin text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me public.members := app.require_admin(p_token);
begin
  perform app.check_pin(p_pin);
  update public.members set pin_hash = extensions.crypt(p_pin, extensions.gen_salt('bf')),
    failed_attempts = 0, locked_until = null
  where id = p_member_id and family_id = me.family_id;
  if not found then raise exception 'member_not_found'; end if;
  delete from public.sessions where member_id = p_member_id;
end $$;

create or replace function public.admin_remove_member(p_token text, p_member_id uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me public.members := app.require_admin(p_token);
begin
  if p_member_id = me.id then raise exception 'cannot_remove_self'; end if;
  if (select draw_status from public.families where id = me.family_id) = 'drawn' then raise exception 'already_drawn'; end if;
  delete from public.members where id = p_member_id and family_id = me.family_id;
  if not found then raise exception 'member_not_found'; end if;
end $$;

create or replace function public.change_my_pin(p_token text, p_old text, p_new text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me public.members := app.auth(p_token);
begin
  perform app.check_pin(p_new);
  if me.pin_hash <> extensions.crypt(coalesce(p_old, ''), me.pin_hash) then raise exception 'wrong_pin'; end if;
  update public.members set pin_hash = extensions.crypt(p_new, extensions.gen_salt('bf')) where id = me.id;
end $$;

-- Nur für die Edge Function (service_role): Token prüfen + Tageslimit
create or replace function public.avatar_begin(p_token text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me public.members := app.auth(p_token);
begin
  if (select count(*) from public.avatar_jobs where member_id = me.id and created_at > now() - interval '1 day') >= 6 then
    raise exception 'avatar_limit';
  end if;
  insert into public.avatar_jobs (member_id) values (me.id);
  return jsonb_build_object('member_id', me.id, 'family_id', me.family_id, 'color', me.color);
end $$;

create or replace function public.avatar_finish(p_member_id uuid, p_path text) returns void
language sql volatile security definer set search_path = '' as $$
  update public.members set avatar_path = p_path where id = p_member_id
$$;

-- Rechte: alles zu, dann gezielt öffnen
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema app from public, anon, authenticated;
grant usage on schema app to service_role;
grant execute on function
  public.create_family(text, text, text, int, date),
  public.get_family_public(text),
  public.join_family(text, text, text),
  public.login(text, uuid, text),
  public.logout(text),
  public.get_overview(text),
  public.list_wishes(text, uuid),
  public.list_my_reservations(text),
  public.upsert_wish(text, uuid, text, int, text, text, text, int),
  public.delete_wish(text, uuid),
  public.toggle_reservation(text, uuid),
  public.update_family(text, text, int, date),
  public.set_exclusions(text, jsonb),
  public.run_draw(text),
  public.reset_draw(text),
  public.admin_reset_pin(text, uuid, text),
  public.admin_remove_member(text, uuid),
  public.change_my_pin(text, text, text)
to anon, authenticated;
grant execute on function public.avatar_begin(text), public.avatar_finish(uuid, text) to service_role;
