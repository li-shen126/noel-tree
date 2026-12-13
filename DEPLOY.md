# Deploy

The app is an Express server with a JSON database. Accounts, trees, sessions
and wishes live on the home NAS. Cloudflare Pages is the public edge and
proxies requests to the NAS; the NAS remains the only datastore.

## Architecture

```text
browser
  -> https://tree.yiban.win              (Cloudflare Pages, custom domain)
  -> Pages advanced worker                (_worker.js proxy)
  -> https://tree-origin.0110330.xyz
  -> Cloudflare Tunnel (cf-tunnel)
  -> http://127.0.0.1:4380 on the NAS     (Docker: noel-tree)
  -> /opt/noel-tree/data/db.json          (bind mount)
```

`tree.yiban.win` must be a proxied CNAME to `noel-tree-3jh.pages.dev`.
`tree-origin.0110330.xyz` is a proxied CNAME to the tunnel UUID
`48444fb8-3556-462d-8896-4fa71548d704.cfargotunnel.com`.

## NAS app

The NAS runs Debian 12 and Docker. The app lives under `/opt/noel-tree`:

```bash
cd /opt/noel-tree
sudo docker compose up -d --build
sudo docker compose ps
curl -fsS http://127.0.0.1:4380/health
```

The container listens only on `127.0.0.1:4380`, is `restart: unless-stopped`,
and stores the JSON database in `/opt/noel-tree/data` (bind mount to
`/app/data`). Docker is enabled at boot.

### Updating the app

Upload the changed application files to `/opt/noel-tree`, then:

```bash
cd /opt/noel-tree
sudo docker compose up -d --build
```

The Pages worker only changes when the proxy itself changes. To redeploy Pages:

```bash
CLOUDFLARE_EMAIL='...' CLOUDFLARE_API_KEY='...' CLOUDFLARE_ACCOUNT_ID='489bd2d9e2639cdbd0c8fba280a0efd9' \
  npx wrangler@4.42.0 pages deploy pages-proxy \
  --project-name=noel-tree --branch=main --commit-dirty=true
```

### Backup / restore

```bash
# backup (database + app files)
sudo tar -czf /opt/noel-tree/backup-$(date +%Y%m%d-%H%M).tar.gz \
  -C /opt/noel-tree data server.js lib/db.js views public

# restore
sudo docker compose stop
sudo tar -xzf /opt/noel-tree/backup-YYYYMMDD-HHMM.tar.gz -C /opt/noel-tree
sudo docker compose start
```

The database is plain JSON (`data/db.json`), so it can also be copied while the
container is stopped.

## Tunnel

`/opt/cloudflared/config.yml` contains the NAS services:

```yaml
ingress:
  - hostname: vault.0110330.xyz
    service: http://127.0.0.1:8080
  - hostname: comments.0110330.xyz
    service: http://127.0.0.1:8091
  - hostname: tree-origin.0110330.xyz
    service: http://127.0.0.1:4380
  - service: http_status:404
```

The `tree.yiban.win` hostname is intentionally **not** used as the tunnel
hostname: it points at Pages, and Pages proxies to the origin. This keeps the
public hostname on Cloudflare Pages while all writes still hit the NAS.

After editing the tunnel config:

```bash
sudo docker restart cf-tunnel
```

## Cloudflare Pages

- Project: `noel-tree` (`noel-tree-3jh.pages.dev`)
- Mode: Direct Upload / advanced worker
- Source directory: `pages-proxy`
- Production branch: `main`
- Environment: `NOEL_ORIGIN=https://tree-origin.0110330.xyz` (the worker
  defaults to this value)
- Custom domain: `tree.yiban.win`

`pages-proxy/_worker.js` forwards the method, body, headers, cookies and
`X-Forwarded-Host` to the NAS origin. That is what lets the origin generate
share links and QR codes with the public hostname.

Create the Pages project and custom domain through the API/dashboard, then
create the proxied CNAME `tree` -> `noel-tree-3jh.pages.dev`. Wait for the
Pages certificate to become active before testing.

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4380` | Express listen port |
| `DATA_DIR` | `./data` | JSON DB directory |
| `PUBLIC_BASE_URL` | request host | Optional fixed absolute URL for share links |
| `TZ` | `Asia/Shanghai` | Christmas reveal time |

`PUBLIC_BASE_URL` can stay empty in production: the Pages worker sets
`X-Forwarded-Host: tree.yiban.win`, so share links and QR codes use the public
domain automatically.

## Notes

- The demo account (`demo` / `demo1234`) and `/t/demo` are seeded only when the
  database is empty. Delete `data/db.json` before first production start if
  you do not want the demo content.
- The site is intentionally server-rendered. Pages is a proxy, not a static
  export; the origin must stay reachable over the tunnel.
- A user becomes the owner after creating the first tree. The owner can create
  more trees; ownership is checked per tree.
- Wishes are only shown to the tree owner after `revealAt` (December 25,
  00:00, Asia/Shanghai). Public tree pages never render the message bodies.
