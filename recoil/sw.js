// RECOIL without a network. The page comes fresh when there is a connection; its files carry their version in the address, so what is here is never asked for twice
const C = 'recoil-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('recoil') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
const bare = u => u.split('?')[0];
// a page that has loaded everything says what it is made of: files first, the page last, so the saved set always fits together
self.addEventListener('message', e => {
  const m = e.data; if (!m || !m.page) return;
  e.waitUntil((async () => {
    const c = await caches.open(C);
    for (const f of m.files) if (!(await c.match(f))) { const r = await fetch(f); if (!r.ok) return; await c.put(f, r); }
    const r = await fetch(m.page + '?u=1', { cache: 'no-cache' }), t = await r.clone().text(); if (!r.ok || !t.includes(m.build)) return;
    await c.put(m.page, new Response(t, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
    const now = new Set(m.files); for (const k of await c.keys()) if (k.url.includes('?v=') && !now.has(k.url) && m.files.some(f => bare(f) === bare(k.url))) await c.delete(k);
    for (const w of await self.clients.matchAll({ includeUncontrolled: true })) w.postMessage('saved');
  })().catch(() => {}));
});
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin || u.search.startsWith('?u=')) return;
  if (q.mode === 'navigate') {
    const net = fetch(q, { cache: 'no-cache' }), old = () => caches.open(C).then(c => c.match(u.origin + u.pathname.replace(/index\.html$/, '')));
    e.respondWith((async () => { const slow = new Promise(f => setTimeout(f, 3000)).then(old); try { const r = await Promise.race([net, slow.then(x => x || net)]); if (r.ok) return r; return (await old()) || r; } catch { return (await old()) || Response.error(); } })());
    return;
  }
  e.respondWith(caches.open(C).then(c => c.match(q.url)).then(r => r || fetch(q)));
});
