const MENU_ORIGIN = 'https://yemekhane.cu.edu.tr'
const IMAGE_ORIGIN = 'https://yemekhaneyonetim.cu.edu.tr'
const UA = 'Mozilla/5.0 (compatible; cukurova-app-proxy/2.0; +https://cukurova.app)'

const MENU_TTL = 300
const MENU_STALE_TTL = 86400
const IMAGE_TTL = 86400

const LEGACY = /^\/(default|yemek-goster)\.asp$/i
const IMAGE = /^\/yemekler\/([\w.\-]+\.(?:png|jpe?g|webp|gif))$/i

export default {
    async fetch(request, env, ctx) {
        if (request.method !== 'GET' && request.method !== 'HEAD') {
            return new Response('Method Not Allowed', { status: 405, headers: { allow: 'GET, HEAD' } })
        }
        const url = new URL(request.url)

        if (url.pathname === '/' || url.pathname === '') {
            return proxyMenu(ctx)
        }
        const img = url.pathname.match(IMAGE)
        if (img) {
            return proxyImage(`${IMAGE_ORIGIN}/static/yemekler/${img[1]}`, ctx)
        }
        if (LEGACY.test(url.pathname)) {
            return new Response('Gone: yemekhane sitesi yenilendi, "/" kullanın', { status: 410 })
        }
        return new Response('Not Found', { status: 404 })
    },
}

const cache = () => (typeof caches !== 'undefined' ? caches.default : null)
const key = (name) => new Request(`https://yemekhane-proxy.internal/${name}`)

async function proxyMenu(ctx) {
    const c = cache()
    const fresh = c && (await c.match(key('menu-fresh')))
    if (fresh) return withHeader(fresh, 'x-proxy-cache', 'HIT')

    try {
        const upstream = await fetch(`${MENU_ORIGIN}/`, {
            headers: { 'User-Agent': UA, Accept: 'text/html' },
            signal: AbortSignal.timeout(20000),
        })
        const body = await upstream.text()
        if (!upstream.ok || !body.includes('daily-menu-container')) {
            throw new Error(`upstream ${upstream.status}`)
        }
        const clean = (ttl) =>
            new Response(body, {
                status: 200,
                headers: {
                    'content-type': 'text/html; charset=utf-8',
                    'cache-control': `public, max-age=${ttl}`,
                    'x-proxy-fetched-at': new Date().toISOString(),
                },
            })
        if (c) {
            const save = Promise.all([c.put(key('menu-fresh'), clean(MENU_TTL)), c.put(key('menu-stale'), clean(MENU_STALE_TTL))])
            ctx?.waitUntil ? ctx.waitUntil(save) : await save
        }
        return withHeader(clean(MENU_TTL), 'x-proxy-cache', 'MISS')
    } catch (err) {
        const stale = c && (await c.match(key('menu-stale')))
        if (stale) return withHeader(stale, 'x-proxy-stale', '1')
        return new Response(`Upstream unavailable: ${err.message}`, { status: 502 })
    }
}

async function proxyImage(target, ctx) {
    const upstream = await fetch(target, {
        headers: { 'User-Agent': UA },
        cf: { cacheEverything: true, cacheTtl: IMAGE_TTL },
    })
    const headers = new Headers()
    const ct = upstream.headers.get('content-type')
    if (ct) headers.set('content-type', ct)
    headers.set('cache-control', upstream.ok ? `public, max-age=${IMAGE_TTL}` : 'no-store')
    return new Response(upstream.body, { status: upstream.status, headers })
}

function withHeader(res, k, v) {
    const r = new Response(res.body, res)
    r.headers.set(k, v)
    return r
}
