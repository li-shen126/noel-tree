/**
 * Cloudflare Pages advanced-mode worker.
 *
 * The site itself is Express on the home NAS. Pages is only the public edge:
 * every request is forwarded to the private origin behind Cloudflare Tunnel.
 *
 * Set the ORIGIN environment variable in the Pages project to:
 *   https://tree-origin.0110330.xyz
 */
const DEFAULT_ORIGIN = 'https://tree-origin.0110330.xyz'

function originFor(env) {
  return new URL(env.ORIGIN || DEFAULT_ORIGIN)
}

export default {
  async fetch(request, env) {
    const incoming = new URL(request.url)
    const origin = originFor(env)
    const target = new URL(incoming.pathname + incoming.search, origin)

    const headers = new Headers(request.headers)
    headers.set('Host', origin.host)
    headers.set('X-Forwarded-Host', incoming.host)
    headers.set('X-Forwarded-Proto', 'https')
    const clientIp = request.headers.get('CF-Connecting-IP')
    if (clientIp) headers.set('X-Forwarded-For', clientIp)

    const init = {
      method: request.method,
      headers,
      redirect: 'manual',
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      init.body = request.body
    }

    const response = await fetch(target.toString(), init)
    const out = new Headers(response.headers)
    out.set('X-Noel-Edge', 'cloudflare-pages')
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: out,
    })
  },
}
