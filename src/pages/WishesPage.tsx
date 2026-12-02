import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, ApiError, type Wish } from '../lib/api';
import { useSession } from '../ctx';
import { formatPrice, hostOf, normalizeUrl, parsePrice } from '../lib/util';
import { canSeeWishes } from '../lib/visibility';
import { WishIcon } from '../components/WishIcon';

const emptyForm = { id: '', title: '', price: '', url: '', note: '', image: '', priority: 2 };

function WishForm({ token, initial, onSave, onCancel }: { token: string; initial: typeof emptyForm; onSave: (f: typeof emptyForm) => Promise<void>; onCancel: () => void }) {
  const [f, setF] = useState(initial); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const preview = async () => {
    const u = normalizeUrl(f.url); if (!u) return;
    const p = await api.linkPreview(token, u);
    if (p) setF((cur) => ({ ...cur, url: u, title: cur.title || p.title || '', price: cur.price || (p.price != null ? String(p.price).replace('.', ',') : '') }));
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await onSave(f); } catch (x) { setErr(x instanceof ApiError ? x.message : 'Fehler'); setBusy(false); }
  };
  return (
    <form className="card" onSubmit={submit}>
      <div className="field"><label htmlFor="wt">Name des Wunsches</label>
        <div className="row"><WishIcon title={f.title} /><input id="wt" required maxLength={120} value={f.title} onChange={set('title')} placeholder="z. B. Kopfhörer" autoFocus /></div>
        <span className="hint">Das Symbol ergibt sich aus dem Namen.</span></div>
      <div className="field"><label htmlFor="wu">Link (optional)</label><input id="wu" inputMode="url" value={f.url} onChange={set('url')} onBlur={() => void preview()} placeholder="https://…" autoCapitalize="none" /></div>
      <div className="field"><label htmlFor="wp">Preis in € (optional)</label><input id="wp" inputMode="decimal" value={f.price} onChange={set('price')} placeholder="z. B. 29,90" /></div>
      <div className="field"><label htmlFor="wn">Notiz (Größe, Farbe …)</label><input id="wn" maxLength={500} value={f.note} onChange={set('note')} /></div>
      <div className="field"><label>Wie wichtig?</label>
        <div className="row">{[1, 2, 3].map((n) => <button key={n} type="button" className="chip" aria-pressed={f.priority === n} onClick={() => setF({ ...f, priority: n })}>{'★'.repeat(n)}</button>)}</div></div>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn" disabled={busy}>Speichern</button>
      <button type="button" className="btn ghost" style={{ marginTop: 8 }} onClick={onCancel}>Abbrechen</button>
    </form>
  );
}

export function WishesPage() {
  const { memberId = '' } = useParams();
  const nav = useNavigate();
  const { slug, token, ov, toast } = useSession();
  const [wishes, setWishes] = useState<Wish[] | null>(null);
  const [form, setForm] = useState<typeof emptyForm | null>(null);
  const member = ov.family.members.find((m) => m.id === memberId);
  const mine = memberId === ov.me.id;

  const visible = canSeeWishes(ov, memberId);
  const load = useCallback(async () => { if (!visible) { setWishes([]); return; } try { setWishes(await api.listWishes(token, memberId)); } catch { setWishes([]); } }, [token, memberId, visible]);
  useEffect(() => { setWishes(null); setForm(null); void load(); }, [load]);

  if (!member) return <p className="hint">Person nicht gefunden.</p>;

  const save = async (f: typeof emptyForm) => {
    await api.upsertWish(token, { id: f.id || undefined, title: f.title, price_cents: parsePrice(f.price), url: normalizeUrl(f.url), note: f.note || null, image_url: f.image || null, priority: f.priority });
    setForm(null); await load();
  };
  const remove = async (id: string) => { if (confirm('Wunsch löschen?')) { await api.deleteWish(token, id); await load(); } };
  const reserve = async (w: Wish) => {
    try { await api.toggleReservation(token, w.id); await load(); } catch (e) { toast(e instanceof ApiError ? e.message : 'Fehler'); await load(); }
  };
  const sum = (wishes ?? []).reduce((a, w) => a + (w.price_cents ?? 0), 0);
  const budget = ov.family.budget_cents;

  return (
    <div>
      <div className="chips" role="group" aria-label="Person">
        {ov.family.members.filter((m) => canSeeWishes(ov, m.id)).map((m) => (
          <button key={m.id} className="chip" aria-pressed={m.id === memberId} onClick={() => nav(`/f/${slug}/w/${m.id}`)}>
            <span className="dot" style={{ background: m.color }} />{m.id === ov.me.id ? 'Ich' : m.name}{m.is_admin && <span className="badge">Admin</span>}
          </button>
        ))}
      </div>
      <h2>{mine ? 'Meine Wünsche' : `Wünsche von ${member.name}`} {member.is_admin && <span className="badge">Admin</span>}</h2>
      {!visible && <div className="card"><b>Diese Liste ist verborgen</b><p className="hint" style={{ marginBottom: 0 }}>In dieser Gruppe siehst du nur die Wünsche deiner Wichtelperson. Die Admin hat das so eingestellt.</p></div>}
      <p className="hint">{mine ? 'Was andere reservieren, siehst du nicht. Überraschung bleibt Überraschung.' : `Reserviere, damit nichts doppelt kommt.${budget != null && sum > 0 ? ` Summe ${formatPrice(sum)}, Budget ${formatPrice(budget)}.` : ''}`}</p>
      {mine && !form && <button className="btn" style={{ marginBottom: 14 }} onClick={() => setForm({ ...emptyForm })}>Wunsch hinzufügen</button>}
      {form && <WishForm token={token} initial={form} onSave={save} onCancel={() => setForm(null)} />}
      {visible && wishes === null && <div className="loading">Lade …</div>}
      {visible && wishes?.length === 0 && <p className="hint">{mine ? 'Noch nichts auf deiner Liste.' : 'Noch keine Wünsche.'}</p>}
      {wishes?.map((w) => (
        <div key={w.id} className="card wish">
          <WishIcon title={w.title} />
          <div>
            <div className="t">{w.title} <span className="stars" aria-label={`Wichtigkeit ${w.priority} von 3`}>{'★'.repeat(w.priority)}</span></div>
            <div className="m">{w.url ? <a href={w.url} target="_blank" rel="noopener noreferrer">{hostOf(w.url)}</a> : 'ohne Link'}{w.note ? ` · ${w.note}` : ''}</div>
            {mine ? (
              <div style={{ marginTop: 4 }}>
                <button className="res" onClick={() => setForm({ id: w.id, title: w.title, price: w.price_cents != null ? String(w.price_cents / 100).replace('.', ',') : '', url: w.url ?? '', note: w.note ?? '', image: w.image_url ?? '', priority: w.priority })}>Bearbeiten</button>{' '}
                <button className="res" onClick={() => void remove(w.id)}>Löschen</button>
              </div>
            ) : (
              <button className="res" aria-pressed={!!w.reserved_by_me} disabled={!!w.reserved && !w.reserved_by_me} onClick={() => void reserve(w)}>
                {w.reserved_by_me ? 'Du besorgst das ✓' : w.reserved ? 'Schon reserviert' : 'Ich besorg’s'}
              </button>
            )}
          </div>
          <div className="price">{formatPrice(w.price_cents)}</div>
        </div>
      ))}
    </div>
  );
}
