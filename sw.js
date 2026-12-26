// TILT without internet: the newest page when there is a connection, the last one seen when there is not
const C = 'tilt-2', AUDIO = ['sfx.mp3?v=724da743', 'prime.bin?v=e1b13b21', 'music/lounge.mp3?v=f858524e', 'music/cards.mp3?v=c50d120b', 'music/floor.mp3?v=baa319e7', 'music/gun.mp3?v=8f65c4d5', 'music/end.mp3?v=ccd2a88c'], FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
// the sounds and the music come down quietly once the game is running; what is already here is not asked for twice
self.addEventListener('message', e => { if (e.data === 'audio') e.waitUntil((async () => { const c = await caches.open(C); for (const k of await c.keys()) if (/\.(mp3|bin)\?v=/.test(k.url) && !AUDIO.some(f => k.url.endsWith(f))) await c.delete(k); for (const f of AUDIO) if (!(await c.match(f))) { const r = await fetch(f).catch(() => null); if (r && r.ok) await c.put(f, r); } })()); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
const keep = (key, r) => { if (r && (r.ok || r.type === 'opaque')) { const q = r.clone(); return caches.open(C).then(c => c.put(key, q)).then(() => r, () => r); } return r; };
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || /version\.txt$/.test(u.pathname) || /^\?u=/.test(u.search)) return;   // questions about new versions go straight to the internet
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
