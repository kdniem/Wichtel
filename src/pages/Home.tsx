import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { rememberedFamily } from '../lib/session';

export function Home() {
  const nav = useNavigate();
  const [code, setCode] = useState('');
  const last = rememberedFamily();
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const m = code.trim().match(/([a-z]+-[a-z0-9]{6,})\/?$/i);
    if (m) nav(`/f/${m[1].toLowerCase()}`);
  };
  return (
    <div className="shell"><div className="page stack">
      <h1 style={{ marginTop: 32 }}>Wichteln, ganz ohne Anmeldung</h1>
      <p className="hint">Gründe eine Familie, teile den Link, sammelt Wünsche und lost aus. Jeder bekommt einen Big-Head-Avatar aus einem Foto.</p>
      <Link to="/neu" className="btn" style={{ textDecoration: 'none' }}>Neue Familie gründen</Link>
      {last && <Link to={`/f/${last}`} className="btn ghost" style={{ textDecoration: 'none' }}>Zurück zu meiner Familie</Link>}
      <Link to="/hallo?weiter=/" className="btn ghost" style={{ textDecoration: 'none' }}>So funktioniert’s</Link>
      <form onSubmit={go} className="card" style={{ marginTop: 24 }}>
        <div className="field"><label htmlFor="code">Familiencode oder Link</label>
          <input id="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="z. B. tanne-k7x9q2" autoCapitalize="none" autoCorrect="off" /></div>
        <button className="btn ghost">Beitreten</button>
      </form>
    </div></div>
  );
}
