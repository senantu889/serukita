const CACHE = 'serukita-v1';
const FILES = ['./', 'index.html', 'catur.html', 'analisa.js', 'online.js', 'tictactoe.html', 'tts.html', 'anagram.html', 'anagram-192.png', 'sudoku.html', 'sudoku-192.png', 'manifest.json', 'icon-192.png', 'tts.webmanifest', 'tts-192.png', 'tts-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(FILES.map(f => c.add(f)))));
});

self.addEventListener('activate', e => e.waitUntil(clients.claim()));

// Online: ambil yang terbaru. Offline: pakai simpanan.
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    fetch(r).then(res => {
      if (res.status === 200) {
        const copy = res.clone();
        e.waitUntil(caches.open(CACHE).then(c => c.put(r, copy)));
      }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: true }).then(x => x || Response.error()))
  );
});
