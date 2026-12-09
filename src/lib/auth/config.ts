import 'server-only';
export function authConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const origin = process.env.APP_URL;
  if (!url || !key || !origin) return null;
  try {
    const api = new URL(url), app = new URL(origin);
    const allowed = (u: URL) => u.protocol === 'https:' || (u.protocol === 'http:' && ['localhost','127.0.0.1'].includes(u.hostname));
    if (!allowed(api) || !allowed(app) || app.username || app.password || app.pathname !== '/' || app.search || app.hash) return null;
    if (process.env.NODE_ENV === 'production' && app.protocol !== 'https:') return null;
    return { url: api.origin, key, origin: app.origin, secure: app.protocol === 'https:' };
  } catch { return null; }
}
