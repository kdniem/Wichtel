// KI-Avatare sind vorerst aus. Zum Einschalten VITE_AVATARS=on setzen (und OPENAI_API_KEY in Supabase hinterlegen).
export const AVATARS_ENABLED = import.meta.env.VITE_AVATARS === 'on';

// Weihnachtsschmuck: automatisch vom 1. Dezember bis 6. Januar. VITE_XMAS=on|off erzwingt es.
export function isChristmasSeason(d = new Date()): boolean {
  const flag = import.meta.env.VITE_XMAS;
  if (flag === 'on') return true;
  if (flag === 'off') return false;
  return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
}
export const XMAS = isChristmasSeason();
