import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { saveSession } from '../lib/session';
import { parsePrice } from '../lib/util';
import { PinPad } from '../components/PinPad';

export function CreateFamily() {
  const nav = useNavigate();
  const [step, setStep] = useState<1 | 2>(1);
  const [f, setF] = useState({ family: '', me: '', budget: '', date: '' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const create = useCallback(async (pin: string) => {
    setBusy(true); setErr('');
    try {
      const r = await api.createFamily(f.family, f.me, pin, parsePrice(f.budget), f.date || null);
      saveSession(r.slug, { token: r.token, memberId: r.member_id });
      nav(`/f/${r.slug}?neu=1`, { replace: true });
    } catch (e) { setErr(e instanceof ApiError ? e.message : 'Fehler'); setBusy(false); }
  }, [f, nav]);

  return (
    <div className="shell"><div className="page">
      <h1 style={{ marginTop: 24 }}>Neue Familie</h1>
      {step === 1 ? (
        <form onSubmit={(e) => { e.preventDefault(); setStep(2); }}>
          <div className="field"><label htmlFor="fn">Name der Familie</label><input id="fn" required maxLength={60} value={f.family} onChange={set('family')} placeholder="Familie Müller" /></div>
          <div className="field"><label htmlFor="mn">Dein Name</label><input id="mn" required maxLength={40} value={f.me} onChange={set('me')} placeholder="Anna" /></div>
          <div className="field"><label htmlFor="bg">Budget pro Geschenk in € (optional)</label><input id="bg" inputMode="decimal" value={f.budget} onChange={set('budget')} placeholder="30" /></div>
          <div className="field"><label htmlFor="dt">Bescherung am (optional)</label><input id="dt" type="date" value={f.date} onChange={set('date')} /></div>
          <button className="btn">Weiter</button>
        </form>
      ) : (
        <div>
          <p className="hint" style={{ textAlign: 'center' }}>Wähle eine 4-stellige PIN. Damit meldest du dich später wieder an.</p>
          <PinPad onComplete={create} disabled={busy} />
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn ghost" onClick={() => setStep(1)} disabled={busy}>Zurück</button>
        </div>
      )}
    </div></div>
  );
}
