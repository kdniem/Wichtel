import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { markOnboarded, safeNext } from '../lib/onboarding';

const C = { green: '#3F7D6E', red: '#D9654B', gold: '#E8B04B', blue: '#7FA7C9', plum: '#8A5A83' };

function Person({ x, c, y = 112 }: { x: number; c: string; y?: number }) {
  return (
    <g>
      <rect x={x - 22} y={y} width={44} height={18} fill={c} />
      <ellipse cx={x} cy={y + 18} rx={22} ry={6} fill={c} />
      <ellipse cx={x} cy={y} rx={22} ry={6} fill="rgba(255,255,255,.3)" />
      <rect x={x - 8} y={y - 24} width={16} height={22} rx={7} fill={c} />
      <circle cx={x} cy={y - 34} r={12} fill="#F0C8A4" />
      <circle cx={x - 4} cy={y - 35} r={1.6} fill="#22252A" /><circle cx={x + 4} cy={y - 35} r={1.6} fill="#22252A" />
    </g>
  );
}
function Card({ x, y, c, w = 190 }: { x: number; y: number; c: string; w?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={36} rx={10} fill="var(--card)" />
      <rect x={x + 8} y={y + 7} width={22} height={22} rx={6} fill={c} />
      <rect x={x + 38} y={y + 9} width={70} height={6} rx={3} fill="var(--ink)" opacity={0.8} />
      <rect x={x + 38} y={y + 21} width={46} height={5} rx={2.5} fill="var(--mute)" opacity={0.6} />
      <rect x={x + w - 38} y={y + 13} width={28} height={8} rx={4} fill="var(--ink)" opacity={0.8} />
    </g>
  );
}

function IllFamily() {
  return (
    <svg viewBox="0 0 320 170" role="img" aria-label="Drei Personen, über einem Link verbunden">
      <rect x={84} y={14} width={152} height={26} rx={13} fill="var(--card)" />
      <text x={160} y={31} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--ink)">tanne-k7x9q2m4pa</text>
      {[85, 160, 235].map((x) => <path key={x} d={`M${x} 44V70`} stroke="var(--mute)" strokeWidth={2} strokeDasharray="3 5" strokeLinecap="round" />)}
      <Person x={85} c={C.green} /><Person x={160} c={C.red} /><Person x={235} c={C.gold} />
    </svg>
  );
}
function IllWishes() {
  return (
    <svg viewBox="0 0 320 170" role="img" aria-label="Eine Liste mit Wünschen, Preis und Link">
      <Card x={65} y={16} c={C.blue} /><Card x={65} y={62} c={C.gold} /><Card x={65} y={108} c={C.plum} />
      {[0, 1, 2].map((i) => <text key={i} x={273} y={39 + i * 46} fontSize={12} fill="var(--gold, #E8B04B)">{'★'.repeat(3 - i)}</text>)}
    </svg>
  );
}
function IllReserve() {
  return (
    <svg viewBox="0 0 320 170" role="img" aria-label="Wunsch mit Knopf Ich besorg’s">
      <Card x={65} y={26} c={C.blue} />
      <rect x={95} y={86} width={130} height={32} rx={16} fill={C.green} />
      <text x={160} y={107} textAnchor="middle" fontSize={13} fontWeight={700} fill="#fff">Ich besorg’s ✓</text>
      <g transform="translate(250 102)"><circle r={13} fill="var(--card)" /><path d="M-6 0l4 4 8-9" stroke={C.green} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
      <text x={160} y={150} textAnchor="middle" fontSize={11} fill="var(--mute)">Die beschenkte Person sieht es nicht</text>
    </svg>
  );
}
function IllDraw() {
  const pts = Array.from({ length: 6 }, (_, i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 6; return [160 + 62 * Math.cos(a), 88 + 62 * Math.sin(a)]; });
  const cols = [C.green, C.red, C.gold, C.blue, C.plum, '#9DBF8E'];
  return (
    <svg viewBox="0 0 320 170" role="img" aria-label="Eine Linie von einer Person zur gezogenen Person">
      <circle cx={160} cy={88} r={62} fill="none" stroke="var(--line)" strokeWidth={2} strokeDasharray="2 7" strokeLinecap="round" />
      <path d={`M${pts[0][0]} ${pts[0][1] + 12}C${pts[0][0] + 70} ${pts[0][1] + 50} ${pts[3][0] + 70} ${pts[3][1] - 60} ${pts[3][0]} ${pts[3][1] - 12}`} fill="none" stroke={cols[3]} strokeWidth={5} strokeLinecap="round" />
      {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={13} fill={cols[i]} opacity={i === 0 || i === 3 ? 1 : 0.4} />)}
      <g transform="translate(160 88)"><rect x={-13} y={-6} width={26} height={19} rx={3} fill={C.red} /><rect x={-15} y={-12} width={30} height={8} rx={3} fill={C.gold} /><rect x={-2.5} y={-12} width={5} height={25} fill="#fff" /></g>
    </svg>
  );
}

const STEPS = [
  { title: 'Familie gründen und Link teilen', Ill: IllFamily,
    text: 'Eine Person gründet die Familie und teilt den Link, zum Beispiel per WhatsApp. Wer ihn hat, tritt mit Namen und einer 4-stelligen PIN bei. Ein Konto braucht niemand.',
    tip: 'Merk dir deine PIN. Vergessen? Die Admin kann sie zurücksetzen.' },
  { title: 'Wünsche eintragen', Ill: IllWishes,
    text: 'Unter „Wünsche“ trägst du ein, was du dir wünschst: mit Preis, Link, Notiz und Wichtigkeit. Je genauer, desto leichter wird das Schenken.',
    tip: 'Ein Produktlink füllt Titel, Bild und Preis oft von selbst aus.' },
  { title: 'Geschenke reservieren', Ill: IllReserve,
    text: 'Schau dir die Wünsche an und tippe auf „Ich besorg’s“. So kauft niemand doppelt. Die beschenkte Person sieht deine Reservierung nicht, die Überraschung bleibt.',
    tip: 'Deine Einkaufsliste findest du unter „Mehr“. Die Admin kann einstellen, ob du alle Listen siehst oder nur die deiner gezogenen Person.' },
  { title: 'Auslosen und beschenken', Ill: IllDraw,
    text: 'Sind alle dabei, lost die Admin aus. Du öffnest dein Geschenk und siehst, wen du beschenkst. Niemand sieht, wer wen gezogen hat. Paare lassen sich vorher ausschließen.',
    tip: 'Nach der Auslosung kommt niemand mehr neu dazu.' },
];

export function Onboarding() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [i, setI] = useState(0);
  const last = i === STEPS.length - 1;
  const go = () => { markOnboarded(); nav(safeNext(params.get('weiter')), { replace: true }); };
  const next = () => (last ? go() : setI(i + 1));

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setI((n) => Math.min(n + 1, STEPS.length - 1));
      if (e.key === 'ArrowLeft') setI((n) => Math.max(n - 1, 0));
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);

  const { title, text, tip, Ill } = STEPS[i];
  return (
    <div className="shell"><div className="page">
      <div className="top" style={{ marginTop: 8 }}>
        <span className="hint">Schritt {i + 1} von {STEPS.length}</span>
        <button className="btn ghost small" onClick={go}>Überspringen</button>
      </div>
      <div className="onb-ill" key={i}><Ill /></div>
      <div role="region" aria-live="polite" style={{ marginTop: 18, minHeight: 300 }}>
        <h1 style={{ fontSize: 'clamp(26px,7vw,34px)' }}>{title}</h1>
        <p>{text}</p>
        <div className="card" style={{ marginBottom: 0 }}><span className="hint">Tipp:</span> {tip}</div>
      </div>
      <div className="pin-dots" aria-hidden="true" style={{ margin: '20px 0 12px' }}>
        {STEPS.map((_, n) => <i key={n} className={n === i ? 'on' : ''} />)}
      </div>
      <div className="row">
        {i > 0 && <button className="btn ghost" onClick={() => setI(i - 1)}>Zurück</button>}
        <button className="btn" onClick={next}>{last ? 'Los geht’s' : 'Weiter'}</button>
      </div>
    </div></div>
  );
}
