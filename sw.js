// Rende! — service worker (PWA offline). Mude CACHE_VERSAO a cada release para atualizar quem já instalou.
const CACHE_VERSAO = 'rende-v3.1.4-b3'; // 3.1.4, publicação 3 (manifest e ícones na pasta; instalação offline tolerante a arquivo faltando). Mude a cada publicação: -b2, -b3…
const CASCA = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
// v3.1.2 · Fotos das telas vazias: guardadas se existirem. Se alguma faltar na pasta imagens/, a instalação continua (o app mostra uma ilustração no lugar)
const FOTOS = ['vazia-despensa.jpg', 'vazia-freezer.jpg', 'vazia-lista.jpg', 'vazia-receitas.jpg', 'novidades.jpg', 'parabens.jpg'].map((f) => './imagens/' + f);

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(CACHE_VERSAO)
      // v3.1.4 b3: só o index.html é obrigatório; manifest, ícones e fotos entram se existirem
      .then((c) => c.addAll(['./index.html']).then(() => Promise.all([...CASCA, ...FOTOS].map((f) => c.add(f).catch(() => null)))))
      .then(() => self.skipWaiting())
  );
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
