const shell = 'terradex-shell-2'
const files = ['/offline.html', '/globe.svg', '/icon-192.png', '/icon-512.png']
self.addEventListener('install', (e) => e.waitUntil(caches.open(shell).then((c) => c.addAll(files))))
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('terradex-shell-') && k !== shell)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
)
self.addEventListener('fetch', (e) => {
  const r = e.request,
    u = new URL(r.url)
  if (u.origin !== location.origin || r.method !== 'GET' || u.pathname.startsWith('/api/')) return
  if (r.mode === 'navigate') e.respondWith(fetch(r).catch(() => caches.match('/offline.html')))
  else if (files.includes(u.pathname))
    e.respondWith(caches.match(u.pathname).then((c) => c || fetch(r)))
})
