// Sitzung pro Familie im Browser (nur Komfort; Gültigkeit prüft der Server)
type Saved = { token: string; memberId: string };
const key = (slug: string) => `wichtel:${slug}`;

export function loadSession(slug: string): Saved | null {
  try {
    const raw = localStorage.getItem(key(slug));
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}
export function saveSession(slug: string, s: Saved) {
  try { localStorage.setItem(key(slug), JSON.stringify(s)); } catch { /* privater Modus */ }
  rememberFamily(slug);
}
export function clearSession(slug: string) {
  try { localStorage.removeItem(key(slug)); } catch { /* ignore */ }
}
export function rememberedFamily(): string | null {
  try { return localStorage.getItem('wichtel:last'); } catch { return null; }
}
function rememberFamily(slug: string) {
  try { localStorage.setItem('wichtel:last', slug); } catch { /* ignore */ }
}
