// Offline support: network-first for pages, cache-first for hashed assets.
const CACHE = 'keek-v1'

// Precache the page and its hashed assets so the very first visit already works offline.
async function precache() {
  const cache = await caches.open(CACHE)
  const page = await fetch('./', { cache: 'no-cache' })
  const html = await page.clone().text()
  const assets = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map((match) => match[1])
  await cache.put('./', page)
  await cache.addAll(assets)
  await self.skipWaiting()
}

self.addEventListener('install', (event) => event.waitUntil(precache()))
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

async function store(request, response) {
  if (response.ok) {
    const cache = await caches.open(CACHE)
    await cache.put(request, response.clone())
  }
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return

  const isHashed = new URL(request.url).pathname.includes('/assets/')
  event.respondWith(
    (async () => {
      const cached = await caches.match(request, { ignoreVary: true })
      if (isHashed && cached) return cached
      try {
        return await store(request, await fetch(request))
      } catch (error) {
        if (cached) return cached
        throw error
      }
    })(),
  )
})
