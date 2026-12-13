# English Lab sync Worker

One JSON blob per device group in Cloudflare Workers KV, guarded by a shared secret.
The app keeps working on the device alone whenever this is unreachable.

## Deploy (dashboard, no terminal)

1. Cloudflare dashboard → Workers & Pages → Create → Worker, name it `english-lab-sync`.
2. Edit the code, paste everything from `sync-worker.js`, Deploy.
3. Storage & Databases → KV → Create namespace `EL_KV`.
4. Back in the Worker → Settings → Bindings → add KV namespace binding: variable name `EL_KV`, pick the namespace.
5. Settings → Variables → add a secret `SYNC_SECRET` with a long random string (40+ characters).
6. Copy the Worker URL (`https://english-lab-sync.<your-subdomain>.workers.dev`).
7. In English Lab → Settings → التزامن: tick the box, paste the URL and the same secret, press احفظ الإعدادات then زامن دلوقتي.

## Deploy (wrangler)

```bash
npm i -g wrangler
wrangler login
wrangler kv namespace create EL_KV      # copy the id into wrangler.toml
wrangler secret put SYNC_SECRET         # type the secret
wrangler deploy
```

## API

- `GET  /?u=<group>` with header `x-sync-key: <secret>` → the stored blob `{data, savedAt}` or `{data:null}`.
- `PUT  /?u=<group>` with the same header and a JSON body → stores it.
- Anything else → 405. Wrong or missing secret → 401.

The group name (`u`) keeps separate devices or people apart; leave it `default` for one person.
