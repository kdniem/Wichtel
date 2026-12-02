import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { useNavigate } from 'react-router-dom';
import { api, ApiError, type Reservation } from '../lib/api';
import { useSession } from '../ctx';
import { formatPrice, hostOf, parsePrice } from '../lib/util';
import { MiniFigure } from '../components/Stage';
import { WishIcon } from '../components/WishIcon';

function shareUrl(slug: string) { return `${location.origin}${location.pathname}#/f/${slug}`; }

export function MorePage() {
  const { slug, token, ov, refresh, logout, toast } = useSession();
  const nav = useNavigate();
  const { family, me } = ov;
  const url = shareUrl(slug);
  const [qr, setQr] = useState('');
  const [res, setRes] = useState<Reservation[]>([]);
  const [name, setName] = useState(family.name);
  const [budget, setBudget] = useState(family.budget_cents != null ? String(family.budget_cents / 100).replace('.', ',') : '');
  const [date, setDate] = useState(family.exchange_date ?? '');
  const [vis, setVis] = useState<'all' | 'receiver'>(family.wish_visibility);
  const [pins, setPins] = useState({ old: '', next: '' });
  const [err, setErr] = useState('');

  useEffect(() => { void QRCode.toDataURL(url, { margin: 1, width: 320 }).then(setQr); }, [url]);
  useEffect(() => { void api.myReservations(token).then(setRes).catch(() => {}); }, [token]);

  const attempt = async (fn: () => Promise<unknown>, ok: string) => {
    setErr('');
    try { await fn(); await refresh(); toast(ok); } catch (e) { setErr(e instanceof ApiError ? e.message : 'Fehler'); }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(url); toast('Link kopiert'); } catch { toast('Bitte Link von Hand kopieren'); } };
  const total = res.reduce((s, r) => s + (r.price_cents ?? 0), 0);
  const drawn = family.draw_status === 'drawn';

  return (
    <div className="stack">
      <h2>Familie einladen</h2>
      <div className="card">
        <p className="hint">Wer diesen Link hat, kann beitreten und sieht alle Wunschlisten. Teile ihn nur in der Familie, zum Beispiel per Familiengruppe.</p>
        <div className="share">{url}</div>
        <p className="hint" style={{ marginTop: 8 }}>Code: <b>{slug}</b></p>
        {qr && <img className="qr" src={qr} alt="QR-Code zum Familienlink" />}
        <div className="row">
          <button className="btn small" onClick={() => void copy()}>Link kopieren</button>
          <a className="btn small ghost" style={{ textDecoration: 'none' }} href={`https://wa.me/?text=${encodeURIComponent(`Wichteln bei ${family.name}: ${url}`)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        </div>
      </div>

      <h2>Meine Einkaufsliste</h2>
      {res.length === 0 ? <p className="hint">Du hast noch nichts reserviert.</p> : (
        <div className="card">
          {res.map((r) => (
            <div key={r.wish_id} className="row" style={{ padding: '6px 0', justifyContent: 'space-between' }}>
              <span className="row"><WishIcon title={r.title} size={36} /><span><b>{r.title}</b><br /><span className="hint">für {r.for_name}{r.url ? ` · ${hostOf(r.url)}` : ''}</span></span></span>
              <span className="price">{formatPrice(r.price_cents)}</span>
            </div>
          ))}
          {total > 0 && <p className="hint" style={{ marginTop: 8 }}>Summe {formatPrice(total)}</p>}
        </div>
      )}

      {me.is_admin && (<>
        <h2>Einstellungen</h2>
        <form className="card" onSubmit={(e) => { e.preventDefault(); void attempt(() => api.updateFamily(token, name, parsePrice(budget), date || null, vis), 'Gespeichert'); }}>
          <div className="field"><label htmlFor="sn">Name der Familie</label><input id="sn" required value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="field"><label htmlFor="sb">Budget in €</label><input id="sb" inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} /></div>
          <div className="field"><label htmlFor="sd">Bescherung am</label><input id="sd" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
          <div className="field"><label htmlFor="sv">Wer sieht welche Wünsche?</label>
            <select id="sv" value={vis} onChange={(e) => setVis(e.target.value as 'all' | 'receiver')}>
              <option value="all">Alle sehen alle Wunschlisten</option>
              <option value="receiver">Nur die Wünsche der gezogenen Person</option>
            </select>
            <span className="hint">{vis === 'all' ? 'Jede Person kann jede Liste ansehen und Geschenke reservieren.' : 'Jede Person sieht nur die eigene Liste und nach der Auslosung die Liste ihrer Wichtelperson. Auch du als Admin.'}</span>
          </div>
          <button className="btn">Speichern</button>
        </form>
        <h3>Mitglieder</h3>
        {family.members.map((m) => (
          <div key={m.id} className="card row" style={{ justifyContent: 'space-between' }}>
            <span className="row"><MiniFigure m={m} size={36} /><b>{m.name}</b>{m.is_admin && <span className="badge">Admin</span>}</span>
            {m.id !== me.id && (
              <span className="row">
                <button className="btn ghost small" onClick={() => { const p = prompt(`Neue PIN für ${m.name} (4 Ziffern):`); if (p) void attempt(() => api.adminResetPin(token, m.id, p), 'PIN gesetzt'); }}>PIN</button>
                {!drawn && <button className="btn ghost small" onClick={() => { if (confirm(`${m.name} entfernen?`)) void attempt(() => api.adminRemoveMember(token, m.id), 'Entfernt'); }}>Entfernen</button>}
              </span>
            )}
          </div>
        ))}
      </>)}

      <h2>Mein Zugang</h2>
      <form className="card" onSubmit={(e) => { e.preventDefault(); void attempt(() => api.changeMyPin(token, pins.old, pins.next), 'PIN geändert').then(() => setPins({ old: '', next: '' })); }}>
        <div className="field"><label htmlFor="po">Aktuelle PIN</label><input id="po" inputMode="numeric" maxLength={4} pattern="[0-9]{4}" required value={pins.old} onChange={(e) => setPins({ ...pins, old: e.target.value })} /></div>
        <div className="field"><label htmlFor="pn">Neue PIN</label><input id="pn" inputMode="numeric" maxLength={4} pattern="[0-9]{4}" required value={pins.next} onChange={(e) => setPins({ ...pins, next: e.target.value })} /></div>
        <button className="btn ghost">PIN ändern</button>
      </form>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn ghost" onClick={() => nav(`/hallo?weiter=${encodeURIComponent(`/f/${slug}/mehr`)}`)}>So funktioniert’s</button>
      <button className="btn ghost" onClick={() => { logout(); nav(`/f/${slug}`); }}>Abmelden</button>
    </div>
  );
}
