const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } });

function blockedHost(h: string): boolean {
  h = h.toLowerCase();
  if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || !h.includes('.')) return true;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h) || h.includes(':')) return true; // keine IP-Adressen
  return false;
}

const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
function meta(html: string, ...names: string[]): string | undefined {
  for (const n of names) {
    const re = new RegExp(`<meta[^>]+(?:property|name)=["']${n}["'][^>]*>`, 'i');
    const tag = html.match(re)?.[0];
    const c = tag?.match(/content=["']([^"']*)["']/i)?.[1];
    if (c) return decode(c.trim());
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  let url: URL;
  try { url = new URL((await req.json()).url); } catch { return json({ error: 'bad_url' }, 400); }
  if (!/^https?:$/.test(url.protocol) || blockedHost(url.hostname)) return json({ error: 'bad_url' }, 400);

  let html = '';
  try {
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(5000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; WichtelBot/1.0)', accept: 'text/html' } });
    if (!res.ok || blockedHost(new URL(res.url).hostname)) return json({});
    const reader = res.body!.getReader(); let size = 0; const chunks: Uint8Array[] = [];
    while (size < 400_000) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); size += value.length; }
    reader.cancel().catch(() => {});
    html = new TextDecoder().decode(await new Blob(chunks).arrayBuffer());
  } catch { return json({}); }

  const title = meta(html, 'og:title', 'twitter:title') ?? decode(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? '');
  let image = meta(html, 'og:image', 'twitter:image');
  if (image) { try { image = new URL(image, url).toString(); if (!/^https?:/.test(image)) image = undefined; } catch { image = undefined; } }
  const amount = meta(html, 'product:price:amount', 'og:price:amount');
  const price = amount ? Number(amount.replace(',', '.')) : undefined;
  return json({ title: title?.slice(0, 120) || undefined, image, price: Number.isFinite(price) ? price : undefined });
});
