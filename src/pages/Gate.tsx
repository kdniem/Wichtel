import { useCallback, useEffect, useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import { isOnboarded } from '../lib/onboarding';
import { api, ApiError, type Family, type Overview } from '../lib/api';
import { clearSession, loadSession, saveSession } from '../lib/session';
import { SessionCtx } from '../ctx';
import { PinPad } from '../components/PinPad';
import { MiniFigure } from '../components/Stage';
import { IconDraw, IconGift, IconMore, IconStage } from '../components/Icons';
import { daysUntil } from '../lib/util';

function Login({ slug, onDone }: { slug: string; onDone: () => void }) {
  const [fam, setFam] = useState<Family | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [name, setName] = useState('');
  const [newPin, setNewPin] = useState(false);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { api.getFamilyPublic(slug).then(setFam).catch((e) => setErr(e.message)); }, [slug]);

  const doLogin = useCallback(async (pin: string) => {
    if (!pick) return;
    setBusy(true); setErr('');
    try { const r = await api.login(slug, pick, pin); saveSession(slug, { token: r.token, memberId: r.member_id }); onDone(); }
    catch (e) { setErr(e instanceof ApiError ? e.message : 'Fehler'); setBusy(false); }
  }, [pick, slug, onDone]);
  const doJoin = useCallback(async (pin: string) => {
    setBusy(true); setErr('');
    try { const r = await api.joinFamily(slug, name, pin); saveSession(slug, { token: r.token, memberId: r.member_id }); onDone(); }
    catch (e) { setErr(e instanceof ApiError ? e.message : 'Fehler'); setBusy(false); setNewPin(false); }
  }, [slug, name, onDone]);

  if (!fam) return <div className="shell"><div className="page">{err ? <p className="err">{err}</p> : <div className="loading">Lade …</div>}</div></div>;
  const me = fam.members.find((m) => m.id === pick);
  return (
    <div className="shell"><div className="page">
      <h1 style={{ marginTop: 24 }}>{fam.name}</h1>
      {!pick && !joining && (<>
        <p className="hint">Wer bist du?</p>
        {fam.members.map((m) => <button key={m.id} className="person" onClick={() => { setErr(''); setPick(m.id); }}><MiniFigure m={m} /><b>{m.name}</b>{m.is_admin && <span className="badge">Admin</span>}</button>)}
        {fam.draw_status === 'open'
          ? <button className="btn ghost" style={{ marginTop: 8 }} onClick={() => { setErr(''); setJoining(true); }}>Ich bin neu hier</button>
          : <p className="hint">Es wurde schon ausgelost, neue Personen können nicht mehr beitreten.</p>}
      </>)}
      {pick && me && (<>
        <div className="row" style={{ justifyContent: 'center', margin: '12px 0' }}><MiniFigure m={me} size={56} /><h2 style={{ margin: 0 }}>{me.name}</h2></div>
        <p className="hint" style={{ textAlign: 'center' }}>Gib deine PIN ein.</p>
        <PinPad onComplete={doLogin} disabled={busy} />
        {err && <p className="err" role="alert" style={{ textAlign: 'center' }}>{err}</p>}
        <button className="btn ghost" onClick={() => setPick(null)}>Zurück</button>
      </>)}
      {joining && !newPin && (
        <form onSubmit={(e) => { e.preventDefault(); setNewPin(true); }}>
          <div className="field"><label htmlFor="nm">Dein Name</label><input id="nm" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} autoFocus /></div>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn">Weiter</button>
          <button type="button" className="btn ghost" style={{ marginTop: 10 }} onClick={() => setJoining(false)}>Zurück</button>
        </form>
      )}
      {joining && newPin && (<>
        <p className="hint" style={{ textAlign: 'center' }}>Wähle eine 4-stellige PIN, {name}.</p>
        <PinPad onComplete={doJoin} disabled={busy} />
        {err && <p className="err" role="alert" style={{ textAlign: 'center' }}>{err}</p>}
      </>)}
    </div></div>
  );
}

export function Gate() {
  const { slug = '' } = useParams();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const [session, setSession] = useState(() => loadSession(slug));
  const [ov, setOv] = useState<Overview | null>(null);
  const [msg, setMsg] = useState('');
  const toast = useCallback((t: string) => { setMsg(t); setTimeout(() => setMsg(''), 2500); }, []);

  const refresh = useCallback(async () => {
    if (!session) return;
    try { setOv(await api.overview(session.token)); }
    catch (e) { if (e instanceof ApiError && e.code === 'invalid_session') { clearSession(slug); setSession(null); setOv(null); } }
  }, [session, slug]);
  useEffect(() => { void refresh(); }, [refresh, pathname]);
  // Aktuell bleiben: wenn andere beitreten, Wünsche pflegen oder auslosen
  useEffect(() => {
    if (!session) return;
    const tick = () => { if (document.visibilityState === 'visible') void refresh(); };
    const id = setInterval(tick, 30_000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, [session, refresh]);

  const logout = useCallback(() => { if (session) void api.logout(session.token).catch(() => {}); clearSession(slug); setSession(null); setOv(null); nav(`/f/${slug}`); }, [session, slug, nav]);

  if (!session) return <Login slug={slug} onDone={() => setSession(loadSession(slug))} />;
  if (!ov) return <div className="shell"><div className="page"><div className="loading">Lade …</div></div></div>;
  if (!isOnboarded()) return <Navigate to={`/hallo?weiter=${encodeURIComponent(pathname)}`} replace />;
  const days = daysUntil(ov.family.exchange_date);
  return (
    <SessionCtx.Provider value={{ slug, token: session.token, ov, refresh, logout, toast }}>
      <div className="shell">
        <div className="page">
          <div className="top">
            <div><div className="fam">{ov.family.name}</div><div className="hint">Hallo {ov.me.name}</div></div>
            {days != null && days >= 0 && <div className="count"><b>{days}</b><span className="hint">{days === 1 ? 'Tag' : 'Tage'}</span></div>}
          </div>
          <Outlet />
        </div>
        <nav className="nav" aria-label="Bereiche">
          <NavLink to={`/f/${slug}`} end><IconStage />Bühne</NavLink>
          <NavLink to={`/f/${slug}/w/${ov.me.id}`}><IconGift />Wünsche</NavLink>
          <NavLink to={`/f/${slug}/los`}><IconDraw />Auslosung</NavLink>
          <NavLink to={`/f/${slug}/mehr`}><IconMore />Mehr</NavLink>
        </nav>
        {msg && <div className="toast" role="status">{msg}</div>}
      </div>
    </SessionCtx.Provider>
  );
}
