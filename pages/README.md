# Pages edge (optional)

This folder is a ready-to-import **Cloudflare Pages advanced mode** project.
It does not contain the app; it is a thin edge reverse proxy to the Express
origin on the NAS:

```text
browser -> tree.yiban.win (Pages worker) -> tree-origin.0110330.xyz (Tunnel) -> NAS:4380
```

1. Create a Pages project from the GitHub repo, with the project root set to
   `pages/` and no build command (output directory `.`).
2. Set `ORIGIN=https://tree-origin.0110330.xyz` if the default changes.
3. Bind the custom domain `tree.yiban.win`.
4. Make sure the Tunnel has a `tree-origin.0110330.xyz -> http://127.0.0.1:4380`
   ingress rule and a proxied DNS record.

If the account token cannot create Pages projects, the app can also be exposed
directly through Cloudflare Tunnel on `tree.yiban.win`; the data still lives on
the NAS either way.
