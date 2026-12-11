// Guarda o app no celular para abrir sem internet.
// Os cheques ficam no próprio celular (localStorage) e nunca passam por aqui.
const CACHE = 'cheques-v7';
const ARQS = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Abre sempre pela cópia guardada (na hora, mesmo sem sinal)
// e, se houver internet, atualiza a cópia em segundo plano para a próxima vez.
self.addEventListener('fetch', e => {
  const req = e.request;
  const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin) return;
  const pagina = req.mode === 'navigate';
  e.respondWith(caches.open(CACHE).then(async cache => {
    const guardado = await cache.match(pagina ? 'index.html' : req, {ignoreSearch: true});
    const daRede = fetch(req).then(r => {
      if (r && r.ok) cache.put(pagina ? 'index.html' : req, r.clone());
      return r;
    }).catch(() => null);
    if (guardado) { e.waitUntil(daRede); return guardado; }
    const r = await daRede;
    return r || cache.match('index.html') || new Response('Sem internet', {status: 503});
  }));
});
