import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Content-Security-Policy nur im Produktions-Build (der Dev-Server braucht Inline-Skripte).
// GitHub Pages kann keine HTTP-Header setzen, deshalb als meta-Tag.
function csp(supabaseUrl: string): Plugin {
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com",
    `img-src 'self' data: ${supabaseUrl}`,
    `connect-src 'self' ${supabaseUrl}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
  return {
    name: 'wichtel-csp',
    apply: 'build',
    transformIndexHtml: (html) =>
      html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />\n    <meta name="referrer" content="no-referrer" />`),
  };
}

// GitHub Pages hostet unter /<repo>/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    base: process.env.VITE_BASE ?? '/Wichtel/',
    plugins: [react(), csp(env.VITE_SUPABASE_URL ?? '')],
  };
});
