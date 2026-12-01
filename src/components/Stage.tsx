import { avatarUrl, type Member } from '../lib/api';
import { hairFor, isLight, shade } from '../lib/util';

function Figure({ m, cx, by, s }: { m: Member; cx: number; by: number; s: number }) {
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
    </g>
  );
}

const COLS = 4, DX = 78, ROW = 82;

export function Stage({ members, meId, onPick }: { members: Member[]; meId: string; onPick: (m: Member) => void }) {
  const rows: Member[][] = [];
  for (let i = 0; i < members.length; i += COLS) rows.push(members.slice(i, i + COLS));
  const h = 60 + rows.length * ROW;
  return (
    <svg className="scene" viewBox={`0 0 320 ${h}`} role="group" aria-label="Familienbühne mit allen Avataren">
      <ellipse cx={160} cy={h - 18} rx={158} ry={22} fill="var(--plate)" />
      {rows.map((row, r) => {
        const total = (row.length - 1) * DX;
        const x0 = 160 - total / 2 + (rows.length > 1 && r % 2 ? 0 : 0);
        const top = 70 + r * ROW;
        return row.map((m, i) => {
          const cx = x0 + i * DX, ink = isLight(m.color) ? '#22252A' : '#fff';
          return (
            <g key={m.id} className="fig" role="button" tabIndex={0} aria-label={`${m.name}${m.id === meId ? ' (du)' : ''}: Wunschliste öffnen`}
              onClick={() => onPick(m)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(m); } }}>
              <rect x={cx - 30} y={top} width={60} height={26} fill={m.color} />
              <ellipse cx={cx} cy={top + 26} rx={30} ry={8} fill={m.color} />
              <ellipse cx={cx} cy={top} rx={30} ry={8} fill={shade(m.color, 0.28)} />
              <text x={cx} y={top + 22} textAnchor="middle" fontSize={12} fontWeight={700} fill={ink}>{m.name.length > 9 ? m.name.slice(0, 8) + '…' : m.name}</text>
              <g style={{ animation: `hop .7s ${(r * COLS + i) * 0.08}s both cubic-bezier(.3,1.4,.5,1)` }}>
                <Figure m={m} cx={cx} by={top + 3} s={3} />
                {m.id === meId && !m.avatar_path && null}
              </g>
            </g>
          );
        });
      })}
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
