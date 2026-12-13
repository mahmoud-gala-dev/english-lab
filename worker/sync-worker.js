// English Lab sync Worker — one blob per user in Workers KV, guarded by a shared secret.
//
// Deploy:
//   1. npm i -g wrangler && wrangler login
//   2. wrangler kv namespace create EL_KV          (copy the id into wrangler.toml)
//   3. wrangler secret put SYNC_SECRET             (type a long random string)
//   4. wrangler deploy
// Then paste the printed https://...workers.dev URL and the same secret into the app's Settings.

export default {
  async fetch(request, env) {
    const cors = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'content-type,x-sync-key',
      'access-control-allow-methods': 'GET,PUT,OPTIONS',
      'access-control-max-age': '86400',
    };
    const json = (body, status = 200) => new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json; charset=utf-8', ...cors },
    });

    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });

    const url = new URL(request.url);
    const given = request.headers.get('x-sync-key') || url.searchParams.get('k') || '';
    if (!env.SYNC_SECRET || given !== env.SYNC_SECRET) return json({ error: 'unauthorized' }, 401);

    // one blob per device group; the app sends ?u=<name>, default "default"
    const user = (url.searchParams.get('u') || 'default').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'default';
    const key = 'state:' + user;

    if (request.method === 'GET') {
      const raw = await env.EL_KV.get(key);
      if (!raw) return json({ data: null, savedAt: 0 });
      return new Response(raw, { headers: { 'content-type': 'application/json; charset=utf-8', ...cors } });
    }

    if (request.method === 'PUT' || request.method === 'POST') {
      const body = await request.text();
      if (!body || body.length > 4000000) return json({ error: 'body missing or too large' }, 413);
      try { JSON.parse(body); } catch (e) { return json({ error: 'not json' }, 400); }
      await env.EL_KV.put(key, body);
      return json({ ok: true, savedAt: Date.now() });
    }

    return json({ error: 'method not allowed' }, 405);
  },
};
