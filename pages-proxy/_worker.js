/**
 * Cloudflare Pages entrypoint.
 *
 * The app itself (accounts, trees, messages and the JSON store) runs on the NAS.
 * This Worker only proxies Pages requests to that origin, so Pages can own the
 * public hostname while all persistent data stays on the NAS.
 */
export default {
  async fetch(request, env) {
    const origin = String(env.NOEL_ORIGIN || 'https://tree-origin.0110330.xyz').replace(/\/+$/, '');
    const incoming = new URL(request.url);
    const target = new URL(incoming.pathname + incoming.search, origin);

    const headers = new Headers(request.headers);
    headers.set('X-Forwarded-Host', incoming.host);
    headers.set('X-Forwarded-Proto', incoming.protocol.replace(':', ''));

    const init = {
      method: request.method,
      headers,
      redirect: 'manual',
    };
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      init.body = request.body;
    }

    const upstream = await fetch(new Request(target.toString(), init));
    const responseHeaders = new Headers(upstream.headers);
    responseHeaders.set('X-Noel-Proxy', 'pages');
    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  },
};
