/* PsychStudy offline support. Bump VERSION on every publish (it matches APP_META.version).
   Cache names MUST start with PREFIX: all isaymotion apps share one origin and one cache storage, so only
   PsychStudy's own caches are ever deleted. Two kinds of cache:
     psychstudy-<version>      the PsychStudy home and shared files; replaced on every publish
     psychstudy-book-<book>    one per book, filled only when the user taps "Download for offline" on the Books page;
                               kept across publishes and refreshed in place whenever its files are fetched online.
   Book pages (kaplan/, stahl/ ...) are inside this worker's scope; they do not register workers of their own.
   Strategy: network first; offline, the cached copy (from the shell cache or the book's cache). */
const PREFIX = 'psychstudy-';
const VERSION = PREFIX + '1.11.0';
const BOOK_PREFIX = PREFIX + 'book-';
const BOOKS = ['kaplan', 'stahl', 'dsm', 'shea', 'mi', 'drugs'];
const CORE = ['./data/howto.js', './js/tour.js', './', './index.html', './css/app.css', './js/app.js', './js/skins.js', './js/ps-schemes.js', './js/ps-bridge.js',
  './data/app-meta.js', './data/changelog.js', './data/hospital.js', './data/strings.js', './data/books.js', './data/drugnames.js', './data/topics.js', './review/index.js', './review/view.js', './review/review.css', './review/qr.js',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
  './icons/favicon-32.png', './icons/favicon-64.png', './icons/apple-touch-icon.png'];
const SCOPE = new URL('./', self.location).pathname;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => Promise.all(CORE.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.indexOf(PREFIX) === 0 && k !== VERSION && k.indexOf(BOOK_PREFIX) !== 0).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
function bookOf(url) {
  if (url.origin !== self.location.origin || url.pathname.indexOf(SCOPE) !== 0) return null;
  const first = url.pathname.slice(SCOPE.length).split('/')[0];
  return BOOKS.indexOf(first) >= 0 ? first : null;
}
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;           // fonts etc.: browser default
  const book = bookOf(url);
  const target = book ? BOOK_PREFIX + book : VERSION;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          if (book) caches.has(target).then((has) => { if (has) caches.open(target).then((c) => c.put(req, copy)); });   // only books the user downloaded
          else if (url.pathname.indexOf(SCOPE) === 0) caches.open(VERSION).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.open(target).then((c) => c.match(req, { ignoreSearch: true })).then((hit) => {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match(book ? SCOPE + book + '/index.html' : './index.html');
        return Response.error();
      }))
  );
});
