// TILT without internet: the newest page when there is a connection, the last one seen when there is not
const C = 'tilt-1', FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
const keep = (key, r) => { if (r && (r.ok || r.type === 'opaque')) { const q = r.clone(); return caches.open(C).then(c => c.put(key, q)).then(() => r, () => r); } return r; };
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET') return;
  if (q.mode === 'navigate') {
    // on a bad connection the saved page opens after four seconds, and the new one waits for the next time
    const net = fetch(q, { cache: 'no-cache' }).then(r => keep('./', r));
    e.waitUntil(net.catch(() => {}));
    const old = () => caches.match('./');
    e.respondWith(Promise.race([net, new Promise(f => setTimeout(f, 4000)).then(old)]).then(r => r || net, () => old()).then(r => r || Response.error()));
    return;
  }
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (font || u.origin === location.origin) e.respondWith(caches.match(q, { ignoreVary: true }).then(r => (r && !(r.type === 'opaque' && q.mode === 'cors') ? r : null) || fetch(q).then(x => keep(q, x))));
});
