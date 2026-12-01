import { createClient } from 'jsr:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } });

const PROMPT = (color: string) =>
  `Turn the person in this photo into a minimal "big head" character: oversized round head, tiny simple body, ` +
  `flat soft-shaded geometric style, muted pastel palette, calm friendly look. Keep the person's hairstyle, hair colour, ` +
  `skin tone, glasses, beard and facial features clearly recognisable. Cosy sweater in the colour ${color}. ` +
  `Full body, facing the viewer, small friendly smile, transparent background, no text, no frame.`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) return json({ error: 'avatar_not_configured' }, 503);

  let form: FormData;
  try { form = await req.formData(); } catch { return json({ error: 'avatar_failed' }, 400); }
  const token = String(form.get('token') ?? '');
  const image = form.get('image');
  if (!token || !(image instanceof File) || image.size === 0 || image.size > 6_000_000) return json({ error: 'avatar_failed' }, 400);

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });

  // Token prüfen und Tageslimit zählen (wirft invalid_session / avatar_limit)
  const begin = await sb.rpc('avatar_begin', { p_token: token });
  if (begin.error) {
    const code = ['invalid_session', 'avatar_limit'].find((c) => begin.error!.message.startsWith(c)) ?? 'avatar_failed';
    return json({ error: code }, code === 'avatar_limit' ? 429 : 401);
  }
  const { member_id, family_id, color } = begin.data as { member_id: string; family_id: string; color: string };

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
    method: 'POST', headers: { Authorization: `Bearer ${apiKey}` }, body,
  });
  if (!ai.ok) { console.error('openai', ai.status, (await ai.text()).slice(0, 300)); return json({ error: 'avatar_failed' }, 502); }
  const b64 = (await ai.json()).data?.[0]?.b64_json as string | undefined;
  if (!b64) return json({ error: 'avatar_failed' }, 502);

  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const path = `${family_id}/${member_id}-${Date.now()}.png`;
  const up = await sb.storage.from('avatars').upload(path, bytes, { contentType: 'image/png', upsert: false });
  if (up.error) { console.error('storage', up.error.message); return json({ error: 'avatar_failed' }, 500); }

  const old = await sb.storage.from('avatars').list(family_id, { search: member_id });
  const stale = (old.data ?? []).map((f) => `${family_id}/${f.name}`).filter((p) => p !== path);
  if (stale.length) await sb.storage.from('avatars').remove(stale);

  await sb.rpc('avatar_finish', { p_member_id: member_id, p_path: path });
  return json({ avatar_path: path });
});
