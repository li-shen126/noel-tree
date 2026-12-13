# Deploy

The app is a small Express server with a JSON database. The database stays on
the home NAS; the public edge is Cloudflare.

## Architecture

```text
browser
  -> https://tree.yiban.win
  -> Cloudflare Pages advanced worker  (optional edge proxy)
  -> https://tree-origin.0110330.xyz
  -> Cloudflare Tunnel (cloudflared)
  -> http://127.0.0.1:4380 on the NAS (Docker)
  -> /app/data/db.json (host bind mount)
```

If the Pages project cannot be created with the available Cloudflare token, the
same tunnel can serve `tree.yiban.win` directly. Only the first hop changes.

## NAS

The NAS runs Debian 12 and Docker. The app is deployed under `/opt/noel-tree`:

```bash
sudo mkdir -p /opt/noel-tree
# upload/extract the release archive here
cd /opt/noel-tree
sudo docker compose up -d --build
sudo docker compose ps
curl -fsS http://127.0.0.1:4380/health
```

The container listens only on `127.0.0.1:4380`; it is not exposed to the LAN.
`./data` is bind-mounted to `/app/data`, so accounts, sessions and messages
survive container rebuilds.

### Backup / restore

```bash
# backup
sudo tar -czf /root/noel-data-$(date +%F).tgz -C /opt/noel-tree data

# restore
sudo docker compose stop
sudo tar -xzf /root/noel-data-YYYY-MM-DD.tgz -C /opt/noel-tree
sudo docker compose start
```

The file is JSON, so it can also be copied while the container is stopped.

## Tunnel

The existing `/opt/cloudflared/config.yml` should contain:

```yaml
ingress:
  - hostname: vault.0110330.xyz
    service: http://127.0.0.1:8080
  - hostname: comments.0110330.xyz
    service: http://127.0.0.1:8091
  - hostname: tree-origin.0110330.xyz
    service: http://127.0.0.1:4380
  - hostname: tree.yiban.win
    service: http://127.0.0.1:4380
  - service: http_status:404
```

Create proxied DNS records:

- `tree-origin.0110330.xyz` CNAME -> `<tunnel-id>.cfargotunnel.com`
- `tree.yiban.win` CNAME -> `<tunnel-id>.cfargotunnel.com` (or to
  `tree-origin.0110330.xyz`)

Both must be **proxied** (orange cloud). Restart the tunnel container after
editing the config:

```bash
sudo docker restart cf-tunnel
```

## Cloudflare Pages (optional edge proxy)

The `pages/` folder is a Pages advanced-mode project. In the Cloudflare
dashboard:

1. Workers & Pages -> Create -> Pages -> Connect to Git -> `li-shen126/noel-tree`.
2. Root directory: `pages`; framework preset: none; build command: empty;
   output directory: `.`.
3. Environment variable: `ORIGIN=https://tree-origin.0110330.xyz`.
4. Deploy, then add custom domain `tree.yiban.win`.

The worker forwards methods, bodies, headers and cookies to the NAS origin.
Sessions and messages are still only on the NAS.

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4380` | Express listen port |
| `DATA_DIR` | `./data` | JSON DB directory |
| `PUBLIC_BASE_URL` | request host | Absolute share URLs / QR codes |
| `TZ` | `Asia/Shanghai` | Christmas reveal time |

`PUBLIC_BASE_URL` should be `https://tree.yiban.win` in production.

## Notes

- The demo account (`demo` / `demo1234`) and `/t/demo` are seeded only when the
  database is empty. Delete `data/db.json` before first production start if
  you do not want the demo content.
- The site is intentionally server-rendered. Do not point Pages at static
  assets only; the origin must be reachable over the tunnel.
