import type { ReactNode } from 'react';
import { iconKeyFor, type IconKey } from '../lib/wishIcon';

// Flache Symbole in den Farben der App (40x40)
const G = '#3F7D6E', R = '#D9654B', Y = '#E8B04B', B = '#7FA7C9', P = '#8A5A83', S = '#9DBF8E', INK = 'var(--ink)';

const ICONS: Record<IconKey, ReactNode> = {
  gift: <><rect x="8" y="17" width="24" height="16" rx="3" fill={R} /><rect x="6" y="12.5" width="28" height="7" rx="3" fill={Y} /><rect x="18" y="12.5" width="4" height="20.5" fill="#fff" /><path d="M20 12.5c-5-7-11-3-7.5 0zM20 12.5c5-7 11-3 7.5 0z" fill={G} /></>,
  book: <><rect x="9" y="7" width="22" height="27" rx="3" fill={B} /><rect x="12.5" y="9.5" width="16.5" height="22" rx="1.5" fill="#fff" /><rect x="16" y="14" width="9.5" height="2.6" rx="1.3" fill={B} /><rect x="16" y="19" width="7" height="2.2" rx="1.1" fill="var(--mute)" opacity=".6" /><rect x="16" y="23.5" width="9" height="2.2" rx="1.1" fill="var(--mute)" opacity=".6" /></>,
  headphones: <><path d="M10.5 24v-4a9.5 9.5 0 0 1 19 0v4" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" /><rect x="7.5" y="22" width="7" height="12" rx="3.5" fill={P} /><rect x="25.5" y="22" width="7" height="12" rx="3.5" fill={P} /></>,
  gamepad: <><rect x="5" y="13" width="30" height="17" rx="8.5" fill={G} /><rect x="10" y="19.5" width="9" height="2.8" rx="1.4" fill="#fff" /><rect x="13.1" y="16.4" width="2.8" height="9" rx="1.4" fill="#fff" /><circle cx="26" cy="19" r="2.2" fill={Y} /><circle cx="30" cy="23.5" r="2.2" fill={R} /></>,
  bricks: <><rect x="11" y="10" width="18" height="11" rx="2.5" fill={Y} /><circle cx="16.5" cy="7.8" r="2.4" fill={Y} /><circle cx="23.5" cy="7.8" r="2.4" fill={Y} /><rect x="7" y="21" width="26" height="12" rx="2.5" fill={R} /><circle cx="13" cy="18.5" r="2.6" fill={R} /><circle cx="20" cy="18.5" r="2.6" fill={R} /><circle cx="27" cy="18.5" r="2.6" fill={R} /></>,
  coffee: <><path d="M8 15h20v8a9 9 0 0 1-9 9h-2a9 9 0 0 1-9-9z" fill={R} /><path d="M28 18h2.5a4 4 0 0 1 0 8H27" fill="none" stroke={Y} strokeWidth="3" /><path d="M14 11c-2-3 2-4 0-7M21 11c-2-3 2-4 0-7" fill="none" stroke="var(--mute)" strokeWidth="2" strokeLinecap="round" /></>,
  shirt: <><path d="M14 8l6 3 6-3 9 6-5 6-3-2.5V33H13V17.5L10 20 5 14z" fill={B} /><path d="M15.5 8.5q4.5 5 9 0" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></>,
  shoe: <><path d="M6 28V16q7 0 10 5l3 3h12q5 1 5 4z" fill={G} /><rect x="5" y="28" width="31" height="5" rx="2.5" fill={INK} /><path d="M13 20l2.5 2.5M17 22.5l2 2" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" /></>,
  bike: <><circle cx="10.5" cy="26" r="6.5" fill="none" stroke={INK} strokeWidth="2.5" /><circle cx="29.5" cy="26" r="6.5" fill="none" stroke={INK} strokeWidth="2.5" /><path d="M10.5 26L16 14h9l4.5 12M16 14l5 12H10.5M25 14h4M14 14h4" fill="none" stroke={R} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></>,
  camera: <><rect x="14" y="7" width="12" height="7" rx="2" fill={P} /><rect x="5" y="11.5" width="30" height="21" rx="5" fill={P} /><circle cx="20" cy="22" r="7.5" fill="#fff" /><circle cx="20" cy="22" r="4.6" fill={B} /><circle cx="31" cy="16.5" r="1.8" fill={Y} /></>,
  phone: <><rect x="11.5" y="4.5" width="17" height="31" rx="4.5" fill={B} /><rect x="14" y="9" width="12" height="21" rx="1.8" fill="#fff" /><circle cx="20" cy="32.7" r="1.2" fill="#fff" /></>,
  laptop: <><rect x="8" y="9" width="24" height="17" rx="2.5" fill={INK} /><rect x="10.5" y="11.5" width="19" height="12" rx="1" fill={B} /><path d="M4 28h32l-2 4.5H6z" fill={Y} /></>,
  watch: <><rect x="15" y="4" width="10" height="32" rx="3" fill={P} /><circle cx="20" cy="20" r="9.5" fill="#fff" stroke={INK} strokeWidth="2.5" /><path d="M20 14v6l4 2.5" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></>,
  jewelry: <><circle cx="20" cy="25" r="8" fill="none" stroke={Y} strokeWidth="3.5" /><path d="M20 6l5 5.5-5 6-5-6z" fill={B} /><path d="M15 11.5h10M20 6l-2 5.5 2 6 2-6z" fill="none" stroke="#fff" strokeWidth="1.2" opacity=".8" strokeLinejoin="round" /></>,
  glasses: <><circle cx="12.5" cy="22" r="6.5" fill="#fff" fillOpacity=".7" stroke={INK} strokeWidth="2.5" /><circle cx="27.5" cy="22" r="6.5" fill="#fff" fillOpacity=".7" stroke={INK} strokeWidth="2.5" /><path d="M19 21q1-1.8 2 0M6 21L3.5 17.5M34 21l2.5-3.5" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" /></>,
  plant: <><path d="M20 26C20 16 12 15 10.5 8.5 18 8 22.5 15 20 26z" fill={G} /><path d="M20 26c1-8 8-9.5 10-15.5-7.5 0-11 6-10 15.5z" fill={S} /><path d="M12.5 25h15l-2 10h-11z" fill={R} /></>,
  candle: <><rect x="13" y="16" width="14" height="17" rx="2.5" fill={Y} /><path d="M20 4.5c4.5 4.5 3.5 8.5 0 9.8-3.5-1.3-4.5-5.3 0-9.8z" fill={R} /><rect x="19.1" y="13" width="1.8" height="4" rx=".9" fill={INK} /><rect x="10" y="33" width="20" height="2.5" rx="1.2" fill={INK} /></>,
  drink: <><path d="M12.5 5.5h15c0 9.5-3 13.5-7.5 13.5S12.5 15 12.5 5.5z" fill={R} /><path d="M13 9h14" stroke="#fff" strokeOpacity=".5" strokeWidth="1.5" /><rect x="19" y="19" width="2" height="12" fill={INK} /><rect x="13.5" y="30.5" width="13" height="3.5" rx="1.75" fill={INK} /></>,
  sweet: <><rect x="7" y="20" width="26" height="13" rx="3" fill={P} /><path d="M7 23.5q3.2-5 6.5 0t6.5 0 6.5 0 6.5 0V20.5q0-2-2-2H9q-2 0-2 2z" fill="#fff" /><rect x="18.8" y="9.5" width="2.4" height="9" rx="1.2" fill={R} /><circle cx="20" cy="7.5" r="2.3" fill={Y} /></>,
  kitchen: <><circle cx="17" cy="22" r="11" fill={INK} /><circle cx="17" cy="22" r="7.5" fill={S} /><rect x="26" y="19.8" width="11" height="4.4" rx="2.2" fill={R} /></>,
  tools: <><rect x="17.8" y="13" width="4.4" height="23" rx="2.2" fill={Y} /><rect x="9" y="6" width="22" height="9" rx="2.5" fill={B} /><rect x="9" y="6" width="7" height="9" rx="2.5" fill={INK} opacity=".25" /></>,
  ball: <><circle cx="20" cy="20" r="13.5" fill="#fff" stroke={INK} strokeWidth="2.5" /><path d="M20 14l5.6 4.1-2.1 6.5h-6.9l-2.1-6.5z" fill={INK} /><path d="M20 14V9.5M25.6 18.1l4.3-1.4M23.5 24.6l2.7 3.7M16.5 24.6l-2.7 3.7M14.4 18.1l-4.3-1.4" stroke={INK} strokeWidth="1.6" strokeLinecap="round" /><circle cx="20" cy="9" r="2.6" fill={INK} /><circle cx="31" cy="16.5" r="2.6" fill={INK} /><circle cx="27" cy="29.5" r="2.6" fill={INK} /><circle cx="13" cy="29.5" r="2.6" fill={INK} /><circle cx="9" cy="16.5" r="2.6" fill={INK} /></>,
  backpack: <><path d="M15.5 12v-2.5a4.5 4.5 0 0 1 9 0V12" fill="none" stroke={INK} strokeWidth="2.5" /><rect x="8.5" y="11" width="23" height="24" rx="8" fill={G} /><rect x="13" y="24" width="14" height="8" rx="3" fill={S} /><path d="M8.5 20h23" stroke={INK} strokeOpacity=".35" strokeWidth="2" /></>,
  suitcase: <><path d="M15 13v-3.5h10V13" fill="none" stroke={INK} strokeWidth="2.5" /><rect x="7" y="12.5" width="26" height="21" rx="4.5" fill={B} /><rect x="13" y="12.5" width="2.6" height="21" fill={INK} opacity=".3" /><rect x="24.4" y="12.5" width="2.6" height="21" fill={INK} opacity=".3" /></>,
  bag: <><path d="M14 15v-3a6 6 0 0 1 12 0v3" fill="none" stroke={INK} strokeWidth="2.5" /><rect x="7.5" y="14" width="25" height="20" rx="5" fill={R} /><circle cx="20" cy="23" r="2" fill={Y} /></>,
  music: <><path d="M17.5 28V9.5l15-3.5v18.5" fill="none" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" /><circle cx="13.5" cy="29" r="4.8" fill={P} /><circle cx="28.5" cy="25" r="4.8" fill={P} /></>,
  paint: <><path d="M20 6C11.5 6 5 12 5 20.5 5 29 11 34 18 34c3 0 4-2 3-4s0-4 3-4h5c4 0 6-2 6-6C35 12 28 6 20 6z" fill={Y} /><circle cx="12.5" cy="19" r="2.6" fill={R} /><circle cx="18" cy="12.5" r="2.6" fill={B} /><circle cx="26.5" cy="13.5" r="2.6" fill={G} /><circle cx="29" cy="21" r="2.4" fill={P} /></>,
  puzzle: <><rect x="9" y="12" width="22" height="22" rx="3" fill={P} /><circle cx="20" cy="10.5" r="4.3" fill={P} /><circle cx="32" cy="23" r="4.3" fill={P} /><circle cx="8" cy="23" r="4.3" fill="var(--plate)" /></>,
  ticket: <><path d="M5 11h30a1 1 0 0 1 1 1v5a3.5 3.5 0 0 0 0 7v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-5a3.5 3.5 0 0 0 0-7v-5a1 1 0 0 1 1-1z" fill={Y} /><path d="M14 13.5v13" stroke={INK} strokeOpacity=".4" strokeWidth="1.8" strokeDasharray="2 3" /><text x="25" y="25" textAnchor="middle" fontSize="12" fontWeight="800" fill={INK}>€</text></>,
  lamp: <><path d="M12 8h16l4.5 15h-25z" fill={Y} /><rect x="19" y="23" width="2" height="9" fill={INK} /><rect x="13" y="31" width="14" height="3.5" rx="1.75" fill={INK} /></>,
  teddy: <><circle cx="11" cy="10" r="4.3" fill={Y} /><circle cx="29" cy="10" r="4.3" fill={Y} /><circle cx="20" cy="20" r="11.5" fill={Y} /><ellipse cx="20" cy="24" rx="5" ry="3.8" fill="#fff" /><circle cx="15.5" cy="18" r="1.5" fill={INK} /><circle cx="24.5" cy="18" r="1.5" fill={INK} /><circle cx="20" cy="22.8" r="1.6" fill={INK} /></>,
};

// Rein dekorativ: der Name steht direkt daneben
export function WishIcon({ title, size = 44 }: { title: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ flex: 'none' }}>
      <rect width="40" height="40" rx="12" fill="var(--plate)" />
      {ICONS[iconKeyFor(title)]}
    </svg>
  );
}
