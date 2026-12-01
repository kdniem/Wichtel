const KEY = 'wichtel:onboarded';

export function isOnboarded(): boolean {
  try { return localStorage.getItem(KEY) === '1'; } catch { return true; } // ohne Speicher nicht nerven
}
export function markOnboarded() {
  try { localStorage.setItem(KEY, '1'); } catch { /* privater Modus */ }
}

// Nur interne Ziele zulassen (kein Weiterleiten auf fremde Adressen)
export function safeNext(next: string | null): string {
  return next && /^\/(f\/[a-z0-9-]+(\/[a-zA-Z0-9\/-]*)?)?$/.test(next) ? next : '/';
}
