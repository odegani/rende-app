// Rende! — service worker (PWA offline). Mude CACHE_VERSAO a cada release para atualizar quem já instalou.
const CACHE_VERSAO = 'rende-v3.1.1-b2'; // 3.1.1, publicação 2 (UX/UI R1 a R10 aplicada). Mude a cada publicação: -b3, -b4…
const CASCA = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(CACHE_VERSAO).then((c) => c.addAll(CASCA)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((chaves) => Promise.all(chaves.filter((k) => k !== CACHE_VERSAO).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (evento) => {
  const req = evento.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Servidor da casa e IA: sempre direto na rede (nunca guardar respostas no cache)
  if (/(^|\.)workers\.dev$/.test(url.hostname) || url.hostname === 'generativelanguage.googleapis.com' || url.pathname === '/status') return;

  // Páginas: tenta a rede (versão nova) e cai no cache quando estiver sem conexão
  if (req.mode === 'navigate') {
    evento.respondWith(
      fetch(req)
        .then((resp) => {
          const copia = resp.clone();
          caches.open(CACHE_VERSAO).then((c) => c.put('./index.html', copia));
          return resp;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Arquivos da própria casa e CDNs (Tailwind, fontes): responde do cache e atualiza em segundo plano
  evento.respondWith(
    caches.match(req).then((emCache) => {
      const buscaRede = fetch(req)
        .then((resp) => {
          if (resp && (resp.status === 200 || resp.type === 'opaque')) {
            const copia = resp.clone();
            caches.open(CACHE_VERSAO).then((c) => c.put(req, copia));
          }
          return resp;
        })
        .catch(() => emCache);
      return emCache || buscaRede;
    })
  );
});
