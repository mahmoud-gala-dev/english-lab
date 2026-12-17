/* English Lab service worker — offline shell, network-first for the app files */
const CACHE = 'english-lab-v74';
const SHELL = [
  './',
  './index.html',
  './styles.css',
  './shell.css',
  './theme.css',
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
  './js/synccrypto.js',
  './js/pdf.js',
  './js/reportpdf.js',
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
  './js/gen.js',
  './js/grammar.js',
  './js/more.js',
  './js/keyboard.js',
  './js/nav.js',
  './js/launcher.js',
  './icon-192.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './icon-512.png',
  './js/art.js',
  './js/shell.js',
  './js/workfeed.js',
  './js/wordgame3.js',
  './js/translatestats.js',
  './js/tenmin.js',
  './js/reading.js',
  './js/backup.js',
  './js/workwriter.js',
  './js/shadow.js',
  './js/placement.js',
  './js/listenreal.js',
  './js/listenlib.js',
  './js/azure.js',
  './js/bankfix.js',
  './js/writekeys.js',
  './js/audio.js',
  './audio/manifest.json',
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
      .catch(async () => {
        const hit = await caches.match(req);
        if (hit) return hit;
        // only a page navigation may fall back to the shell. Handing index.html
        // to a script or style request breaks the whole module graph.
        const wantsHtml = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
        if (wantsHtml) {
          const shell = await caches.match('./index.html');
          if (shell) return shell;
        }
        return new Response('', { status: 504, statusText: 'offline' });
      })
  );
});
