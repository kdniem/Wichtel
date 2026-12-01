import { createClient } from 'jsr:@supabase/supabase-js@2';

// Holt Titel, Bild und Preis aus einer Produktseite. Nur mit gültiger Familien-Sitzung und begrenzt,
// damit die Funktion kein offener Proxy ist. Ziele im internen Netz (SSRF) werden abgelehnt.

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info, x-wichtel-token',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } });

function privateV4(ip: string): boolean {
  const [a, b] = ip.split('.').map(Number);
  return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19)) || a >= 224;
}
function privateV6(ip: string): boolean {
  const s = ip.toLowerCase();
  if (s === '::' || s === '::1') return true;
  if (s.startsWith('::ffff:')) { const v4 = s.slice(7); return v4.includes('.') ? privateV4(v4) : true; }
  return /^f[cd]/.test(s) || /^fe[89ab]/.test(s) || s.startsWith('2001:db8');
}

async function allowed(u: URL): Promise<boolean> {
  if (!/^https?:$/.test(u.protocol) || u.username || u.password) return false;
  if (u.port && u.port !== '80' && u.port !== '443') return false;
  const h = u.hostname.toLowerCase();
  if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || !h.includes('.')) return false;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h) || h.includes(':') || h.startsWith('[')) return false; // keine IP-Adressen
  try {
    const [a, aaaa] = await Promise.all([
      Deno.resolveDns(h, 'A').catch(() => [] as string[]),
      Deno.resolveDns(h, 'AAAA').catch(() => [] as string[]),
    ]);
    const all = [...a, ...aaaa];
    return all.length > 0 && all.every((ip) => (ip.includes(':') ? !privateV6(ip) : !privateV4(ip)));
  } catch { return false; }
}

const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
function meta(html: string, ...names: string[]): string | undefined {
  for (const n of names) {
    const tag = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${n}["'][^>]*>`, 'i'))?.[0];
    const c = tag?.match(/content=["']([^"']*)["']/i)?.[1];
    if (c) return decode(c.trim());
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  const token = req.headers.get('x-wichtel-token') ?? '';
  if (!token) return json({ error: 'invalid_session' }, 401);
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const gate = await sb.rpc('preview_begin', { p_token: token });
  if (gate.error) {
    const rate = gate.error.message.startsWith('rate_limited');
    return json({ error: rate ? 'rate_limited' : 'invalid_session' }, rate ? 429 : 401);
  }

  let start: URL;
  try { start = new URL((await req.json()).url); } catch { return json({ error: 'bad_url' }, 400); }

  let html = '';
  let cur = start;
  try {
    for (let hop = 0; hop < 4; hop++) {
      if (!(await allowed(cur))) return json({});
      const res = await fetch(cur, {
        redirect: 'manual', signal: AbortSignal.timeout(5000),
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; WichtelBot/1.0)', accept: 'text/html' },
      });
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location');
        if (!loc) return json({});
        cur = new URL(loc, cur);
        continue;
      }
      if (!res.ok || !/text\/html|application\/xhtml/i.test(res.headers.get('content-type') ?? '')) return json({});
      const reader = res.body!.getReader();
      let size = 0; const chunks: Uint8Array[] = [];
      while (size < 400_000) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); size += value.length; }
      reader.cancel().catch(() => {});
      html = new TextDecoder().decode(await new Blob(chunks).arrayBuffer());
      break;
    }
  } catch { return json({}); }
  if (!html) return json({});

  const title = meta(html, 'og:title', 'twitter:title') ?? decode(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? '');
  let image = meta(html, 'og:image', 'twitter:image');
  if (image) { try { const u = new URL(image, cur); image = u.protocol === 'https:' ? u.toString() : undefined; } catch { image = undefined; } }
  const amount = meta(html, 'product:price:amount', 'og:price:amount');
  const price = amount ? Number(amount.replace(',', '.')) : undefined;
  return json({
    title: title?.slice(0, 120) || undefined,
    image: image && image.length <= 2000 ? image : undefined,
    price: price != null && Number.isFinite(price) && price >= 0 && price < 1e6 ? price : undefined,
  });
});
