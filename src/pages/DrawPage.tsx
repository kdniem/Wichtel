import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { useSession } from '../ctx';
import { MiniFigure } from '../components/Stage';

function Reveal({ onOpen }: { onOpen: () => void }) {
  const { ov, slug } = useSession();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const r = ov.receiver;
  if (!r) return <p className="hint">Du bist bei dieser Auslosung nicht dabei. Frag die Person, die die Familie angelegt hat.</p>;
  return (
    <div className="reveal">
      {!open ? (
        <>
          <svg viewBox="0 0 120 120" width="160" aria-hidden="true"><rect x="20" y="50" width="80" height="60" rx="8" fill="#D9654B" /><rect x="14" y="36" width="92" height="22" rx="8" fill="#E8B04B" /><rect x="54" y="36" width="12" height="74" fill="#F6F1EA" /><path d="M60 36c-14-22-34-14-26-4s26 4 26 4zm0 0c14-22 34-14 26-4s-26 4-26 4z" fill="#3F7D6E" /></svg>
          <p className="hint">Dein Wichtelkind wartet. Niemand sonst sieht es.</p>
          <button className="btn" onClick={() => { setOpen(true); onOpen(); }}>Geschenk öffnen</button>
        </>
      ) : (
        <>
          <MiniFigure m={r} size={96} />
          <div className="hint">Du beschenkst</div>
          <div className="big" style={{ color: r.color }}>{r.name}</div>
          <p className="hint">{r.wish_count} {r.wish_count === 1 ? 'Wunsch' : 'Wünsche'} auf der Liste</p>
          <button className="btn" onClick={() => nav(`/f/${slug}/w/${r.id}`)}>Wünsche ansehen</button>
        </>
      )}
    </div>
  );
}

export function DrawPage() {
  const { token, ov, refresh, toast } = useSession();
  const { family, me } = ov;
  const drawn = family.draw_status === 'drawn';
  const [a, setA] = useState(''); const [b, setB] = useState('');
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const pairs = ov.exclusions ?? [];
  const name = (id: string) => family.members.find((m) => m.id === id)?.name ?? '?';

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true); setErr('');
    try { await fn(); await refresh(); } catch (e) { setErr(e instanceof ApiError ? e.message : 'Fehler'); }
    finally { setBusy(false); }
  };
  const addPair = () => {
    if (!a || !b || a === b) return;
    if (pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) return;
    void run(() => api.setExclusions(token, [...pairs, [a, b]])).then(() => { setA(''); setB(''); });
  };

  return (
    <div className="stack">
      <h2>Auslosung</h2>
      {drawn ? (
        <>
          <Reveal onOpen={() => {}} />
          {me.is_admin && (
            <div className="card"><b>Admin</b><p className="hint">Die Paarungen siehst du in der App nicht. Ein PIN-Reset würde dir den Zugang zu einem fremden Konto geben, die Person merkt das sofort, weil sie abgemeldet wird. Nur neu auslosen, wenn wirklich nötig: alle bisherigen Paarungen werden verworfen.</p>
              <button className="btn ghost" disabled={busy} onClick={() => { if (confirm('Wirklich neu auslosen? Die bisherigen Paarungen gehen verloren.')) void run(() => api.resetDraw(token)).then(() => toast('Auslosung zurückgesetzt')); }}>Auslosung zurücksetzen</button></div>
          )}
        </>
      ) : me.is_admin ? (
        <>
          <p className="hint">{family.members.length} Personen dabei. In der App siehst du nur deine eigene Person, nicht die Paarungen der anderen.</p>
          <div className="card">
            <h3>Wer soll sich nicht ziehen?</h3>
            <p className="hint">Zum Beispiel Paare. Die Regel gilt in beide Richtungen.</p>
            {pairs.map(([x, y]) => (
              <div key={x + y} className="row" style={{ justifyContent: 'space-between', padding: '6px 0' }}>
                <span>{name(x)} ↔ {name(y)}</span>
                <button className="btn ghost small" disabled={busy} onClick={() => void run(() => api.setExclusions(token, pairs.filter((p) => p[0] !== x || p[1] !== y)))}>Entfernen</button>
              </div>
            ))}
            <div className="row" style={{ marginTop: 8 }}>
              <select aria-label="Person 1" value={a} onChange={(e) => setA(e.target.value)}><option value="">Person …</option>{family.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
              <select aria-label="Person 2" value={b} onChange={(e) => setB(e.target.value)}><option value="">Person …</option>{family.members.filter((m) => m.id !== a).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
            </div>
            <button className="btn ghost" style={{ marginTop: 8 }} disabled={busy || !a || !b} onClick={addPair}>Regel hinzufügen</button>
          </div>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn" disabled={busy || family.members.length < 3} onClick={() => void run(() => api.runDraw(token)).then(() => toast('Ausgelost!'))}>Lose ziehen</button>
          {family.members.length < 3 && <p className="hint">Ihr braucht mindestens 3 Personen. Teile den Familienlink unter „Mehr“.</p>}
        </>
      ) : (
        <p className="hint">Noch nicht ausgelost. Die Person, die die Familie angelegt hat, startet die Auslosung, sobald alle dabei sind.</p>
      )}
    </div>
  );
}
