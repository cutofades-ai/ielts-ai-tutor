const CACHE_NAME = "ielts-ai-lab-v10";

const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/styles.css",
  "./icons/icon.svg",
  "./js/app.js",
  "./js/config.js",
  "./js/criteria.js",
  "./js/bank.js",
  "./js/gemini.js",
  "./js/speaking.js",
  "./js/writing.js",
  "./js/reading.js",
  "./js/listening.js",
  "./js/store.js",
  "./js/planner.js",
  "./js/assess.js",
  "./js/vocab.js",
  "./js/grammar.js",
  "./js/grammardata.js",
  "./js/lessons.js",
  "./js/lessonsdata.js",
  "./js/vocabdata.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network First: всегда берём свежий код, если есть сеть, и отдаём из кэша, если офлайн
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});