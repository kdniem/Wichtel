import { createClient } from 'jsr:@supabase/supabase-js@2';

// Foto -> Big-Head-Avatar. Reihenfolge ist Absicht: erst Sitzung und Limits prüfen (billig), dann erst den Upload lesen.
// Das Foto wird nicht gespeichert, nur an OpenAI zur Bearbeitung geschickt.

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info, x-wichtel-token',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } });

// Weihnachtssaison: 1. Dezember bis 6. Januar
const christmas = (d = new Date()) => d.getUTCMonth() === 11 || (d.getUTCMonth() === 0 && d.getUTCDate() <= 6);

const PROMPT = (color: string) =>
  `Turn the person in this photo into a minimal "big head" character: oversized round head, tiny simple body, ` +
  `flat soft-shaded geometric style, muted pastel palette, calm friendly look. Keep the person's hairstyle, hair colour, ` +
  `skin tone, glasses, beard and facial features clearly recognisable. ` +
  (christmas()
    ? `Christmas theme: the character wears a small red Santa hat with a white brim and pompom (hair still visible below it) ` +
      `and a cosy knitted Christmas sweater in the colour ${color} with a simple white snowflake pattern. `
    : `Cosy sweater in the colour ${color}. `) +
  `Full body, facing the viewer, small friendly smile, transparent background, no text, no frame.`;

const isImage = (b: Uint8Array) =>
  (b[0] === 0xff && b[1] === 0xd8) || // jpeg
  (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) || // png
  (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46); // webp (RIFF)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) return json({ error: 'avatar_not_configured' }, 503);

  const token = req.headers.get('x-wichtel-token') ?? '';
  const len = Number(req.headers.get('content-length') ?? 0);
  if (!token) return json({ error: 'invalid_session' }, 401);
  if (!len || len > 7_000_000) return json({ error: 'avatar_failed' }, 413);

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const begin = await sb.rpc('avatar_begin', { p_token: token });
  if (begin.error) {
    const code = ['invalid_session', 'avatar_limit', 'rate_limited'].find((c) => begin.error!.message.startsWith(c)) ?? 'avatar_failed';
    return json({ error: code }, code === 'invalid_session' ? 401 : code === 'avatar_failed' ? 500 : 429);
  }
  const { member_id, family_id, color } = begin.data as { member_id: string; family_id: string; color: string };

  // Ab hier zählt ein Fehler nicht gegen das Tageslimit
  const fail = async (status: number, code = 'avatar_failed') => {
    await sb.rpc('avatar_abort', { p_member_id: member_id });
    return json({ error: code }, status);
  };

  let image: FormDataEntryValue | null;
  try { image = (await req.formData()).get('image'); } catch { return fail(400); }
  if (!(image instanceof File) || image.size === 0 || image.size > 6_000_000) return fail(400);
  if (!isImage(new Uint8Array(await image.slice(0, 4).arrayBuffer()))) return fail(400);

  const body = new FormData();
  body.append('model', Deno.env.get('OPENAI_IMAGE_MODEL') ?? 'gpt-image-1');
  body.append('image', image, 'foto.jpg');
  body.append('prompt', PROMPT(color));
  body.append('background', 'transparent');
  body.append('output_format', 'png');
  body.append('size', '1024x1024');
  body.append('quality', 'medium');
  body.append('n', '1');

  const ai = await fetch('https://api.openai.com/v1/images/edits', {
    method: 'POST', headers: { Authorization: `Bearer ${apiKey}` }, body, signal: AbortSignal.timeout(120_000),
  }).catch(() => null);
  if (!ai || !ai.ok) { console.error('openai', ai?.status); return fail(502); }
  const b64 = (await ai.json()).data?.[0]?.b64_json as string | undefined;
  if (!b64) return fail(502);

  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const path = `${family_id}/${member_id}-${Date.now()}.png`;
  const up = await sb.storage.from('avatars').upload(path, bytes, { contentType: 'image/png', upsert: false });
  if (up.error) { console.error('storage', up.error.message); return fail(500); }

  const old = await sb.storage.from('avatars').list(family_id, { search: member_id });
  const stale = (old.data ?? []).map((f) => `${family_id}/${f.name}`).filter((p) => p !== path);
  if (stale.length) await sb.storage.from('avatars').remove(stale);

  await sb.rpc('avatar_finish', { p_member_id: member_id, p_path: path });
  return json({ avatar_path: path });
});
