-- Testet Familie anlegen, Beitreten, Login, Wünsche/Reservierung und 300 Auslosungen mit Ausschlüssen.
-- Läuft gegen eine Datenbank mit 0001/0002 und räumt am Ende auf. Ergebnis: eine Zeile 'ok' oder eine Exception.
do $$
declare
  c jsonb; adm text; v_slug text; t jsonb; toks text[] := '{}'; ids uuid[] := '{}'; fam uuid;
  w uuid; r jsonb; bad int;
begin
  c := public.create_family('Testfamilie', 'Anna', '1234', 3000, '2026-12-24');
  adm := c->>'token'; v_slug := c->>'slug';
  ids := ids || (c->>'member_id')::uuid;
  foreach t in array array['"Ben"','"Cara"','"Dino"','"Eva"','"Finn"']::jsonb[] loop
    c := public.join_family(v_slug, t #>> '{}', '0000');
    toks := toks || (c->>'token'); ids := ids || (c->>'member_id')::uuid;
  end loop;
  select family_id into fam from public.members where id = ids[1];

  -- doppelter Name
  begin perform public.join_family(v_slug, 'anna', '1111'); raise exception 'expected name_taken';
  exception when others then if sqlerrm <> 'name_taken' then raise; end if; end;

  -- falsche PIN zählt runter, richtige PIN klappt
  r := public.login(v_slug, ids[2], '9999');
  if r->>'error' <> 'wrong_pin' then raise exception 'login wrong pin: %', r; end if;
  r := public.login(v_slug, ids[2], '0000');
  if r->>'token' is null then raise exception 'login ok failed: %', r; end if;

  -- Wunsch von Ben, Cara reserviert, Ben sieht davon nichts
  w := public.upsert_wish(toks[1], null, 'Buch', 1500, 'https://example.com', null, null, 3);
  if not public.toggle_reservation(toks[2], w) then raise exception 'reserve failed'; end if;
  if (public.list_wishes(toks[1], ids[2]) -> 0) ? 'reserved' then raise exception 'owner sees reservation'; end if;
  if not ((public.list_wishes(toks[3], ids[2]) -> 0 ->> 'reserved')::boolean) then raise exception 'other does not see reservation'; end if;
  begin perform public.toggle_reservation(toks[3], w); raise exception 'expected already_reserved';
  exception when others then if sqlerrm <> 'already_reserved' then raise; end if; end;

  -- Nicht-Admin darf nicht losen
  begin perform public.run_draw(toks[1]); raise exception 'expected not_admin';
  exception when others then if sqlerrm <> 'not_admin' then raise; end if; end;

  -- Ausschlüsse: Anna-Ben, Cara-Dino
  perform public.set_exclusions(adm, jsonb_build_array(jsonb_build_array(ids[1], ids[2]), jsonb_build_array(ids[3], ids[4])));

  for i in 1 .. 300 loop
    r := public.run_draw(adm);
    if not (r ? 'ok') then raise exception 'draw failed: %', r; end if;
    select count(*) into bad from (
      select 1 from public.assignments a where a.family_id = fam and (
        a.giver_id = a.receiver_id
        or exists (select 1 from public.exclusions e where e.a = least(a.giver_id, a.receiver_id) and e.b = greatest(a.giver_id, a.receiver_id)))
      union all select 1 where (select count(distinct receiver_id) from public.assignments where family_id = fam) <> 6
      union all select 1 where (select count(*) from public.assignments where family_id = fam) <> 6) x;
    if bad > 0 then raise exception 'invalid draw in round %', i; end if;
    perform public.reset_draw(adm);
  end loop;

  -- jeder sieht genau seinen Empfänger
  perform public.run_draw(adm);
  if (public.get_overview(toks[1]) -> 'receiver' ->> 'id')::uuid is distinct from
     (select receiver_id from public.assignments where giver_id = ids[2]) then raise exception 'receiver mismatch'; end if;
  if public.get_overview(toks[1]) ? 'assignments' then raise exception 'leak'; end if;

  -- unlösbar: 3 Personen, alle gegenseitig ausgeschlossen
  c := public.create_family('Klein', 'X', '1234');
  perform public.join_family(c->>'slug', 'Y', '1234');
  perform public.join_family(c->>'slug', 'Z', '1234');
  perform public.set_exclusions(c->>'token', (select jsonb_agg(jsonb_build_array(m1.id, m2.id))
    from public.members m1 join public.members m2 on m1.family_id = m2.family_id and m1.id < m2.id
    join public.families f on f.id = m1.family_id where f.slug = c->>'slug'));
  r := public.run_draw(c->>'token');
  if r->>'error' <> 'no_valid_draw' then raise exception 'expected no_valid_draw: %', r; end if;

  delete from public.families f2 where f2.id = fam or f2.slug = c->>'slug';
  raise notice 'ok';
end $$;
select 'ok' as result;
