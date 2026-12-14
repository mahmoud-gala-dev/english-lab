/* English Lab service worker — offline shell, network-first for the app files */
const CACHE = 'english-lab-v43';
const SHELL = [
  './',
  './index.html',
  './styles.css',
  './icon.svg',
  './manifest.webmanifest',
  './js/app.js',
  './js/core.js',
  './js/ai.js',
  './js/data.js',
  './js/translate.js',
  './js/game.js',
  './js/importer.js',
  './js/bulk.js',
  './js/letters.js',
  './js/quiz.js',
  './js/dupes.js',
  './js/srs.js',
  './js/review.js',
  './js/notebook.js',
  './js/plan.js',
  './js/packs.js',
  './js/speech.js',
  './js/sync.js',
  './js/wordgame.js',
  './js/typing.js',
  './js/appinstall.js',
  './js/report.js',
  './js/train.js',
  './js/listen.js',
  './js/challenge.js',
  './js/exportlab.js',
  './js/leveltest.js',
  './js/games.js',
  './js/games2.js',
  './js/learn.js',
  './js/work.js',
  './js/progress.js',
  './js/csvimport.js',
  './js/chatbot.js',
  './js/extras.js',
  './js/starter.js',
  './js/grammar.js',
  './js/more.js',
  './js/keyboard.js',
  './js/nav.js',
  './icon-192.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './icon-512.png',
  './js/art.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // never cache translation / AI calls
  if (url.origin !== location.origin) return;
  event.respondWith(
    fetch(req, { cache: 'no-store' })
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
  );
});
