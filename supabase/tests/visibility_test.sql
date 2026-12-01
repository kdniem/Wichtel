-- Prüft die Sichtbarkeit der Wunschlisten (0004). Wirft eine Exception, wenn etwas nicht stimmt, und räumt auf.
do $$
declare c jsonb; v_slug text; adm text; t text[] := '{}'; ids uuid[] := '{}'; i int; w uuid; r uuid; r_idx int; other int; n int;
begin
  delete from public.rate_events;
  c := public.create_family('Sicht', 'Anna', '1234'); v_slug := c->>'slug'; adm := c->>'token';
  ids := ids || (c->>'member_id')::uuid; t := t || adm;
  foreach r_idx in array array[1, 2, 3] loop
    c := public.join_family(v_slug, 'P' || r_idx, '0000'); ids := ids || (c->>'member_id')::uuid; t := t || (c->>'token');
  end loop;
  for i in 1..4 loop perform public.upsert_wish(t[i], null, 'Wunsch ' || i, 1000, null, null, null, 2); end loop;

  -- Standard: alle sehen alle
  if jsonb_array_length(public.list_wishes(t[1], ids[2])) <> 1 then raise exception 'Standard: Liste nicht sichtbar'; end if;
  if (public.get_overview(t[1]) -> 'family' ->> 'wish_visibility') <> 'all' then raise exception 'Standard nicht all'; end if;

  -- Nur die Admin darf die Einstellung ändern
  begin perform public.update_family(t[2], 'X', null, null, 'receiver'); raise exception 'Nicht-Admin durfte ändern';
  exception when others then if sqlerrm <> 'not_admin' then raise; end if; end;
  begin perform public.update_family(adm, 'Sicht', null, null, 'alle'); raise exception 'ungültiger Wert akzeptiert';
  exception when others then if sqlerrm <> 'invalid_setting' then raise; end if; end;

  perform public.update_family(adm, 'Sicht', null, null, 'receiver');
  perform public.run_draw(adm);

  for i in 1..4 loop
    select receiver_id into r from public.assignments where giver_id = ids[i];
    -- eigene Liste und die der gezogenen Person: sichtbar
    perform public.list_wishes(t[i], ids[i]);
    perform public.list_wishes(t[i], r);
    -- alle anderen: verborgen, auch beim Reservieren
    for other in 1..4 loop
      if ids[other] <> ids[i] and ids[other] <> r then
        begin perform public.list_wishes(t[i], ids[other]); raise exception 'Person % sieht fremde Liste', i;
        exception when others then if sqlerrm <> 'wishes_hidden' then raise; end if; end;
        select id into w from public.wishes where member_id = ids[other];
        begin perform public.toggle_reservation(t[i], w); raise exception 'Person % reserviert fremden Wunsch', i;
        exception when others then if sqlerrm <> 'wishes_hidden' then raise; end if; end;
      end if;
    end loop;
  end loop;

  -- Die Admin hat keine Sonderrechte beim Lesen
  select receiver_id into r from public.assignments where giver_id = ids[1];
  for other in 2..4 loop
    if ids[other] <> r then
      begin perform public.list_wishes(adm, ids[other]); raise exception 'Admin sieht fremde Liste';
      exception when others then if sqlerrm <> 'wishes_hidden' then raise; end if; end;
    end if;
  end loop;

  -- Zurück auf "alle": wieder sichtbar; null lässt die Einstellung unverändert
  perform public.update_family(adm, 'Sicht', null, null, 'all');
  perform public.list_wishes(t[2], ids[3]);
  perform public.update_family(adm, 'Sicht2', null, null, null);
  if (public.get_overview(adm) -> 'family' ->> 'wish_visibility') <> 'all' then raise exception 'null hat Einstellung verändert'; end if;

  delete from public.rate_events;
  delete from public.families where name in ('Sicht', 'Sicht2');
end $$;
select 'ok' as result;
