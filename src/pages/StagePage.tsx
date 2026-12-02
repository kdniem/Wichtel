import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { useSession } from '../ctx';
import { Stage } from '../components/Stage';
import { downscale, formatPrice } from '../lib/util';
import { AVATARS_ENABLED } from '../lib/features';
import { canSeeWishes } from '../lib/visibility';

export function StagePage() {
  const { slug, token, ov, refresh, toast } = useSession();
  const nav = useNavigate();
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const { family, me, receiver } = ov;
  const ready = family.members.filter((m) => m.wish_count > 0).length;

  const upload = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true); setErr('');
    try { await api.generateAvatar(token, await downscale(f)); await refresh(); toast('Dein Avatar steht auf der Bühne!'); }
    catch (e) { setErr(e instanceof ApiError ? e.message : 'Der Avatar konnte nicht erstellt werden.'); }
    finally { setBusy(false); if (file.current) file.current.value = ''; }
  };

  return (
    <div>
      <Stage members={family.members} meId={me.id} onPick={(m) => (canSeeWishes(ov, m.id) ? nav(`/f/${slug}/w/${m.id}`) : toast(family.draw_status === 'drawn' ? 'Du siehst nur die Wünsche deiner Wichtelperson.' : 'Fremde Wünsche siehst du nach der Auslosung, nur die deiner Wichtelperson.'))} />
      <div className="stats">
        <div><b>{family.budget_cents != null ? formatPrice(family.budget_cents) : '–'}</b><span>Budget</span></div>
        <div><b>{ready}/{family.members.length}</b><span>Listen gefüllt</span></div>
        <div><b>{family.draw_status === 'drawn' ? '✓' : 'offen'}</b><span>Auslosung</span></div>
      </div>
      {family.members.some((m) => m.is_admin) && (
        <p className="hint" style={{ marginTop: 8 }}>Admin der Gruppe: <span className="badge">{family.members.find((m) => m.is_admin)!.name}</span></p>
      )}
      {receiver && (
        <button className="card row" style={{ all: 'unset', boxSizing: 'border-box', cursor: 'pointer', width: '100%', display: 'flex', gap: 12, alignItems: 'center', background: 'var(--card)', borderRadius: 20, padding: '14px 16px', marginTop: 10 }}
          onClick={() => nav(`/f/${slug}/w/${receiver.id}`)}>
          <span className="dot" style={{ background: receiver.color, width: 40, height: 40 }} />
          <span style={{ flex: 1, textAlign: 'left' }}><span className="hint">Du beschenkst</span><br /><b style={{ fontSize: 20 }}>{receiver.name}</b></span>
          <span className="hint">Wünsche ›</span>
        </button>
      )}
      {AVATARS_ENABLED && (
        <>
      <div className="card" style={{ marginTop: 10 }}>
        <b>{me.avatar_path ? 'Du stehst auf der Bühne' : 'Dein Platz ist noch leer'}</b>
        <div className="hint">{busy ? 'Wird geformt … das dauert etwa eine halbe Minute.' : me.avatar_path ? 'Neues Foto? Einfach nochmal hochladen.' : 'Lade ein Foto hoch, die KI macht daraus deine Big-Head-Figur.'}</div>
        <div className="hint" style={{ marginTop: 4 }}>Das Foto wird nur für die Bearbeitung an OpenAI geschickt und von uns nicht gespeichert. Nimm nur Fotos von dir selbst.</div>
      </div>
      <input ref={file} type="file" accept="image/*" hidden onChange={(e) => void upload(e.target.files?.[0])} />
      <button className={'btn' + (me.avatar_path ? ' ghost' : '')} disabled={busy} onClick={() => file.current?.click()}>
        {busy ? 'Einen Moment …' : me.avatar_path ? 'Avatar neu erstellen' : 'Foto hochladen'}
      </button>
      {err && <p className="err" role="alert">{err}</p>}
        </>
      )}
      <p className="hint" style={{ marginTop: 12 }}>Tippe auf eine Figur, um ihre Wunschliste zu sehen.</p>
    </div>
  );
}
