import { avatarUrl, type Member } from '../lib/api';
import { XMAS } from '../lib/features';
import { hairFor, isLight, shade } from '../lib/util';

function Hat({ cx, hy, hr }: { cx: number; hy: number; hr: number }) {
  const y = (k: number) => hy - hr * k;
  return (
    <g>
      <path d={`M${cx - hr * 0.98} ${y(0.5)}Q${cx - hr * 0.7} ${y(1.75)} ${cx + hr * 0.95} ${y(1.85)}Q${cx + hr * 0.75} ${y(1.1)} ${cx + hr * 0.98} ${y(0.5)}Z`} fill="#C8402E" />
      <path d={`M${cx - hr * 0.98} ${y(0.5)}Q${cx - hr * 0.78} ${y(1.25)} ${cx - hr * 0.35} ${y(1.5)}Q${cx - hr * 0.7} ${y(1.1)} ${cx - hr * 0.55} ${y(0.5)}Z`} fill="#A83222" />
      <rect x={cx - hr * 1.08} y={y(0.78)} width={hr * 2.16} height={hr * 0.42} rx={hr * 0.21} fill="#fff" />
      <circle cx={cx + hr * 0.95} cy={y(1.85)} r={hr * 0.26} fill="#fff" />
    </g>
  );
}

function Figure({ m, cx, by, s, hat }: { m: Member; cx: number; by: number; s: number; hat?: boolean }) {
  const url = avatarUrl(m.avatar_path);
  if (url) {
    const w = 15 * s * 1.6;
    return <image href={url} x={cx - w / 2} y={by - w * 1.02} width={w} height={w} preserveAspectRatio="xMidYMax meet" />;
  }
  const hr = 7 * s, hy = by - 11 * s - hr + 2 * s, hair = hairFor(m.id);
  return (
    <g>
      <rect x={cx - 5 * s} y={by - 11 * s} width={10 * s} height={11 * s} rx={4 * s} fill={m.color} />
      <circle cx={cx} cy={hy} r={hr} fill="#F0C8A4" />
      <path d={`M${cx - hr} ${hy}a${hr} ${hr} 0 0 1 ${2 * hr} 0q-${hr} -${hr * 0.5} -${2 * hr} 0z`} fill={hair} />
      <circle cx={cx - 2.4 * s} cy={hy + s} r={0.9 * s} fill="#22252A" />
      <circle cx={cx + 2.4 * s} cy={hy + s} r={0.9 * s} fill="#22252A" />
      <path d={`M${cx - 1.6 * s} ${hy + 3.4 * s}q${1.6 * s} ${1.2 * s} ${3.2 * s} 0`} stroke="#22252A" strokeWidth={0.5 * s} fill="none" strokeLinecap="round" />
      {hat && <Hat cx={cx} hy={hy} hr={hr} />}
    </g>
  );
}

function Tree({ x, base, k }: { x: number; base: number; k: number }) {
  const tier = (w: number, y: number, h: number) => (
    <g>
      <path d={`M${x - w} ${y}L${x} ${y - h}L${x + w} ${y}Z`} fill="#2F6B4F" />
      <path d={`M${x - w * 0.62} ${y - h * 0.42}L${x} ${y - h}L${x + w * 0.62} ${y - h * 0.42}Q${x} ${y - h * 0.3} ${x - w * 0.62} ${y - h * 0.42}Z`} fill="#fff" opacity={0.92} />
    </g>
  );
  return (
    <g>
      <rect x={x - 2.5 * k} y={base - 5 * k} width={5 * k} height={6 * k} fill="#7A5232" />
      {tier(13 * k, base - 3 * k, 17 * k)}
      {tier(10 * k, base - 14 * k, 15 * k)}
      {tier(7 * k, base - 24 * k, 13 * k)}
      <path d={`M${x} ${base - 41 * k}l${1.6 * k} ${3.4 * k}l${3.6 * k} .4l-${2.7 * k} ${2.4 * k}l${.9 * k} ${3.6 * k}l-${3.4 * k} -${1.9 * k}l-${3.4 * k} ${1.9 * k}l${.9 * k} -${3.6 * k}l-${2.7 * k} -${2.4 * k}l${3.6 * k} -.4z`} fill="#E8B04B" />
    </g>
  );
}

function Gift({ x, y, c, r }: { x: number; y: number; c: string; r: string }) {
  return (
    <g>
      <rect x={x} y={y} width={16} height={13} rx={2} fill={c} />
      <rect x={x + 6.5} y={y} width={3} height={13} fill={r} />
      <rect x={x} y={y + 4.5} width={16} height={3} fill={r} />
      <path d={`M${x + 8} ${y}c-5-6-9-2-6 0zM${x + 8} ${y}c5-6 9-2 6 0z`} fill={r} />
    </g>
  );
}

const BULBS = ['#C8402E', '#E8B04B', '#7FA7C9', '#3F7D6E'];
const FLAKES = Array.from({ length: 16 }, (_, i) => ({ x: (i * 53) % 316 + 2, r: 1 + (i % 3) * 0.55, d: (i * 0.7) % 6, t: 7 + (i % 5) }));

function Garland() {
  const scallops = [0, 1, 2, 3];
  return (
    <g aria-hidden="true">
      <path d={'M0 12' + scallops.map((k) => `Q${k * 80 + 40} 44 ${k * 80 + 80} 12`).join('')} fill="none" stroke="#2F6B4F" strokeWidth={2} />
      {scallops.flatMap((k) => [0.2, 0.5, 0.8].map((t, j) => {
        const x = k * 80 + 80 * t, y = 12 + 64 * t * (1 - t);
        return <circle key={`${k}-${j}`} className="bulb" style={{ animationDelay: `${((k * 3 + j) % 4) * 0.45}s` }} cx={x} cy={y + 3} r={3.2} fill={BULBS[(k * 3 + j) % 4]} />;
      }))}
    </g>
  );
}

const COLS = 4, DX = 76, ROW = XMAS ? 96 : 82, TOP = XMAS ? 112 : 70;

export function Stage({ members, meId, onPick }: { members: Member[]; meId: string; onPick: (m: Member) => void }) {
  const rows: Member[][] = [];
  for (let i = 0; i < members.length; i += COLS) rows.push(members.slice(i, i + COLS));
  const h = TOP - 10 + rows.length * ROW;
  return (
    <svg className="scene" viewBox={`0 0 320 ${h}`} role="group" aria-label="Familienbühne mit allen Avataren">
      {XMAS && <Garland />}
      <ellipse cx={160} cy={h - 18} rx={158} ry={22} fill="var(--plate)" />
      {XMAS && (
        <g aria-hidden="true">
          <ellipse cx={160} cy={h - 22} rx={150} ry={17} fill="#fff" opacity={0.85} />
          <ellipse cx={70} cy={h - 6} rx={34} ry={6} fill="#fff" opacity={0.9} />
          <ellipse cx={250} cy={h - 5} rx={40} ry={6} fill="#fff" opacity={0.9} />
          <Tree x={14} base={h - 22} k={0.8} />
          <Tree x={306} base={h - 22} k={0.8} />
        </g>
      )}
      {rows.map((row, r) => {
        // Jede zweite Reihe steht auf Lücke zur Reihe dahinter, damit Mützen keine Namen verdecken
        const back = Math.min(COLS, members.length);
        const stagger = r % 2 === 1 && row.length < back;
        const x0 = stagger
          ? 160 - ((back - 1) * DX) / 2 + DX / 2 + Math.floor((back - 1 - row.length) / 2) * DX
          : 160 - ((row.length - 1) * DX) / 2;
        const top = TOP + r * ROW;
        return row.map((m, i) => {
          const cx = x0 + i * DX, ink = isLight(m.color) ? '#22252A' : '#fff';
          return (
            <g key={m.id} className="fig" role="button" tabIndex={0} aria-label={`${m.name}${m.id === meId ? ' (du)' : ''}${m.is_admin ? ', Admin' : ''}: Wunschliste öffnen`}
              onClick={() => onPick(m)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(m); } }}>
              <rect x={cx - 30} y={top} width={60} height={26} fill={m.color} />
              <ellipse cx={cx} cy={top + 26} rx={30} ry={8} fill={m.color} />
              <ellipse cx={cx} cy={top} rx={30} ry={8} fill={shade(m.color, 0.28)} />
              <text x={cx} y={top + 22} textAnchor="middle" fontSize={12} fontWeight={700} fill={ink}>{m.name.length > 9 ? m.name.slice(0, 8) + '…' : m.name}</text>
              {m.is_admin && (
                <g aria-hidden="true" transform={`translate(${cx + 28} ${top + 4})`}>
                  <circle r={9} fill="#E8B04B" stroke="var(--bg)" strokeWidth={2} />
                  <path d="M-5.5 3.5L-6 -2.5L-2.8 0.2L0 -4L2.8 0.2L6 -2.5L5.5 3.5Z" fill="#22252A" />
                </g>
              )}
              <g style={{ animation: `hop .7s ${(r * COLS + i) * 0.08}s both cubic-bezier(.3,1.4,.5,1)` }}>
                <Figure m={m} cx={cx} by={top + 3} s={3} hat={XMAS} />
              </g>
            </g>
          );
        });
      })}
      {XMAS && (
        <g aria-hidden="true">
          <Gift x={34} y={h - 30} c="#3F7D6E" r="#E8B04B" />
          <Gift x={52} y={h - 25} c="#7FA7C9" r="#fff" />
          <Gift x={268} y={h - 29} c="#C8402E" r="#fff" />
          {FLAKES.map((f, i) => (
            <circle key={i} className="flake" cx={f.x} cy={-4} r={f.r} fill="#fff" stroke="rgba(110,140,170,.45)" strokeWidth={0.5}
              style={{ animationDuration: `${f.t}s`, animationDelay: `-${f.d}s` }} />
          ))}
        </g>
      )}
    </svg>
  );
}

export function MiniFigure({ m, size = 40 }: { m: Member; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" style={{ flex: 'none' }}>
      <circle cx="24" cy="24" r="24" fill={shade(m.color, 0.6)} />
      <Figure m={m} cx={24} by={50} s={2.2} />
    </svg>
  );
}
