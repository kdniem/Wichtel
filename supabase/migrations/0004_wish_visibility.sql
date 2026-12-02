-- 0004: Die Admin stellt ein, wer welche Wunschlisten sieht.
--   'all'      = alle sehen alle Wunschlisten (bisheriges Verhalten)
--   'receiver' = jede Person sieht nur die eigene Liste und die Liste ihrer gezogenen Person
-- Wird in der Datenbank erzwungen, nicht nur in der Oberfläche.

alter table public.families add column wish_visibility text not null default 'all'
  check (wish_visibility in ('all', 'receiver'));

create or replace function app.family_json(f public.families) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', f.id, 'slug', f.slug, 'name', f.name, 'budget_cents', f.budget_cents,
    'exchange_date', f.exchange_date, 'draw_status', f.draw_status, 'wish_visibility', f.wish_visibility,
    'members', coalesce((select jsonb_agg(app.member_json(m) order by m.created_at)
                         from public.members m where m.family_id = f.id), '[]'::jsonb))
$$;

create or replace function app.can_see_wishes(me public.members, p_member uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_member = me.id
      or (select wish_visibility from public.families where id = me.family_id) = 'all'
      or exists (select 1 from public.assignments a where a.giver_id = me.id and a.receiver_id = p_member)
$$;
revoke all on function app.can_see_wishes(public.members, uuid) from public, anon, authenticated;

create or replace function public.list_wishes(p_token text, p_member_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me public.members := app.auth(p_token); own boolean := (p_member_id = me.id);
begin
  if not exists (select 1 from public.members where id = p_member_id and family_id = me.family_id) then
    raise exception 'member_not_found';
  end if;
  if not app.can_see_wishes(me, p_member_id) then raise exception 'wishes_hidden'; end if;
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

create or replace function public.toggle_reservation(p_token text, p_wish_id uuid) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare me public.members := app.auth(p_token); owner public.members; holder uuid;
begin
  select m.* into owner from public.wishes w join public.members m on m.id = w.member_id where w.id = p_wish_id;
  if not found or owner.family_id <> me.family_id then raise exception 'wish_not_found'; end if;
  if owner.id = me.id then raise exception 'own_wish'; end if;
  if not app.can_see_wishes(me, owner.id) then raise exception 'wishes_hidden'; end if;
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

-- Einstellungen nur für die Admin; die Sichtbarkeit ist neu dabei (null = unverändert)
drop function public.update_family(text, text, int, date);
create or replace function public.update_family(p_token text, p_name text, p_budget_cents int, p_exchange_date date,
  p_wish_visibility text default null) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me public.members := app.require_admin(p_token);
begin
  if p_wish_visibility is not null and p_wish_visibility not in ('all', 'receiver') then raise exception 'invalid_setting'; end if;
  update public.families set name = trim(p_name), budget_cents = p_budget_cents, exchange_date = p_exchange_date,
    wish_visibility = coalesce(p_wish_visibility, wish_visibility)
  where id = me.family_id;
end $$;
revoke all on function public.update_family(text, text, int, date, text) from public, anon, authenticated;
grant execute on function public.update_family(text, text, int, date, text) to anon, authenticated;
