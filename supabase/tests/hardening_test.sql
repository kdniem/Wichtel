-- Prüft die Härtung aus 0003: Code-Länge, eskalierende PIN-Sperre, Sitzungslimit, Rate-Limits, Avatar-Limits, Wunsch-Constraints.
-- Läuft gegen eine Datenbank mit 0001-0003 und räumt am Ende auf. Wirft eine Exception, wenn etwas nicht stimmt.
do $$
declare c jsonb; v_slug text; mid uuid; tok text; r jsonb; n int; d1 interval; d2 interval;
begin
  delete from public.rate_events;
  c := public.create_family('Hartung', 'Admin', '1234'); v_slug := c->>'slug'; mid := (c->>'member_id')::uuid; tok := c->>'token';
  if length(split_part(v_slug, '-', 2)) <> 10 then raise exception 'slug zu kurz: %', v_slug; end if;

  for i in 1..5 loop r := public.login(v_slug, mid, '0000'); end loop;
  if r->>'error' <> 'locked' then raise exception 'nicht gesperrt: %', r; end if;
  select locked_until - now() into d1 from public.members where id = mid;
  if d1 < interval '14 minutes' or d1 > interval '16 minutes' then raise exception 'erste Sperre falsch: %', d1; end if;
  if public.login(v_slug, mid, '1234')->>'error' <> 'locked' then raise exception 'richtige PIN trotz Sperre akzeptiert'; end if;
  update public.members set locked_until = now() - interval '1 second' where id = mid;
  for i in 1..5 loop r := public.login(v_slug, mid, '0000'); end loop;
  select locked_until - now() into d2 from public.members where id = mid;
  if d2 < interval '29 minutes' or d2 > interval '31 minutes' then raise exception 'zweite Sperre falsch: %', d2; end if;
  perform public.admin_reset_pin(tok, mid, '4321');
  r := public.login(v_slug, mid, '4321');
  if r->>'token' is null then raise exception 'Login nach Reset fehlgeschlagen: %', r; end if;
  if (select lock_count from public.members where id = mid) <> 0 then raise exception 'lock_count nicht zurückgesetzt'; end if;

  for i in 1..14 loop r := public.login(v_slug, mid, '4321'); end loop;
  select count(*) into n from public.sessions where member_id = mid;
  if n > 10 then raise exception 'zu viele Sitzungen: %', n; end if;

  tok := r->>'token';
  begin perform public.upsert_wish(tok, null, 'x', null, null, null, 'http://evil.example/p.png', 2); raise exception 'http-Bild akzeptiert';
  exception when check_violation then null; end;
  begin perform public.upsert_wish(tok, null, 'y', null, 'javascript:alert(1)', null, null, 2); raise exception 'javascript-Link akzeptiert';
  exception when check_violation then null; end;

  delete from public.rate_events;
  insert into public.rate_events (kind) select 'create_family' from generate_series(1, 20);
  begin perform public.create_family('X', 'Y', '1234'); raise exception 'Familien-Limit greift nicht';
  exception when others then if sqlerrm <> 'rate_limited' then raise; end if; end;
  delete from public.rate_events;

  for i in 1..6 loop perform public.avatar_begin(tok); end loop;
  begin perform public.avatar_begin(tok); raise exception 'Personenlimit greift nicht';
  exception when others then if sqlerrm <> 'avatar_limit' then raise; end if; end;
  perform public.avatar_abort(mid);
  perform public.avatar_begin(tok);
  delete from public.avatar_jobs; delete from public.rate_events;
  insert into public.rate_events (kind) select 'avatar' from generate_series(1, 150);
  begin perform public.avatar_begin(tok); raise exception 'globales Avatar-Limit greift nicht';
  exception when others then if sqlerrm <> 'rate_limited' then raise; end if; end;

  delete from public.rate_events;
  delete from public.families where name = 'Hartung';
end $$;
select 'ok' as result;
