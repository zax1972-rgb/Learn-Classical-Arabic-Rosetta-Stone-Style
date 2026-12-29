// Lets the course open without the internet.
// The app itself is saved on the first visit. Pictures and recordings are saved as they are used,
// or all at once by the download button on the home page (see "using it offline" in app.js).
const V = '6edbff131f', APP = 'arabic-pictures-app-' + V, MEDIA = 'arabic-pictures-media';
const SHELL = ['./', 'style.css', 'course.js', 'pics.js', 'app.js', 'files.json', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  'fonts/scheherazade-new-arabic-400-normal.woff2', 'fonts/scheherazade-new-arabic-700-normal.woff2', 'fonts/alegreya-sans-latin-400-normal.woff2',
  'fonts/alegreya-sans-latin-700-normal.woff2', 'fonts/alegreya-sans-latin-800-normal.woff2', 'fonts/alegreya-sans-latin-ext-400-normal.woff2', 'fonts/alegreya-sans-latin-ext-700-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('arabic-pictures-app-') && k !== APP) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const q = e.request, scope = self.registration.scope;
  if (q.method !== 'GET' || !q.url.startsWith(scope)) return;
  const path = q.url.slice(scope.length);
  if (path.startsWith('offline/')) return;                       // the one-file copy is never kept here
  if (/^(audio|pics)\//.test(path)) return e.respondWith((async () => { // these never change under the same address
    const c = await caches.open(MEDIA), old = await c.match(q.url); if (old) return old;
    const r = await fetch(q); if (r.ok && r.status === 200) c.put(q.url, r.clone()); return r;
  })());
  e.respondWith((async () => {
    const c = await caches.open(APP), old = await c.match(q, { ignoreSearch: true }) || (q.mode === 'navigate' ? await c.match('./') : undefined);
    if (old && path.startsWith('fonts/')) return old;
    const net = fetch(q).then(r => { if (r.ok && r.status === 200) c.put(q, r.clone()); return r.ok ? r : old || r; });
    if (!old) return net;
    return Promise.race([net.catch(() => old), new Promise(f => setTimeout(() => f(old), 3000))]);
  })());
});
