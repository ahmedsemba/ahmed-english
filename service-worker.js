const CACHE_NAME = "ahmed-english-pwa-v8";
const CORE_FILES = [
  "./",
  "./index.html",
  "./offline.html",
  "./manifest.json",
  "./app.css",
  "./logo.svg",
  "./logo.png",
  "./brand-app-icon.webp",

  // Homepage styles and scripts
  "./assistant-bot.css",
  "./home-info.css",
  "./home-services.css",
  "./home-services-modal.css",
  "./home-layout.css",
  "./home-redesign.css",
  "./section-directory.css",
  "./daily-life.css",
  "./visitor-counter.js",
  "./platform.js",
  "./daily-learning.js",
  "./word-of-day.js",
  "./home-info.js",
  "./daily-life.js",
  "./audio-feedback.js",
  "./assistant-bot-data.js",
  "./assistant-bot.js",
  "./matches-today.js",
  "./matches-today.json",
  "./listen-quran.html",
  "./yesterday-highlights.html",
  "./yesterday-highlights.css",
  "./yesterday-highlights.js",
  "./matches-yesterday.json",

  // Offline study, games and calculator
  "./study-space.html",
  "./games.html",
  "./games.css",
  "./classic-game.html",
  "./games.js",
  "./game-extra.html",
  "./game-extra.css",
  "./game-extra.js",
  "./calculator.html",
  "./calculator.css",
  "./calculator.js"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // A single unavailable optional file must not prevent the whole app shell
    // from being installed for offline use.
    await Promise.all(CORE_FILES.map(path =>
      cache.add(path).catch(error => {
        console.warn("Offline cache skipped:", path, error);
        return null;
      })
    ));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith("ahmed-english-pwa-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) return cached;

        const offlinePage = await caches.match("./offline.html", { ignoreSearch: true });
        if (offlinePage) return offlinePage;

        const homePage = await caches.match("./index.html", { ignoreSearch: true });
        if (homePage) return homePage;

        return new Response("أنت غير متصل بالإنترنت. افتح المنصة مرة أخرى بعد الاتصال لتحميل ملفاتها.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);

    // Frequently refreshed JSON data (news, matches, market prices, etc.)
    // must try the network first. Keep the last successful copy as an
    // offline fallback so the PWA still works without an internet connection.
    if (/\.json$/i.test(url.pathname)) {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          await cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) return cached;
        return new Response("", { status: 504, statusText: "Offline data unavailable" });
      }
    }

    // Static app files remain cache-first for fast loading and offline use.
    const cached = await caches.match(request, { ignoreSearch: true });
    if (cached) return cached;

    try {
      const response = await fetch(request);
      if (response && response.ok && (response.type === "basic" || response.type === "default")) {
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      return new Response("", { status: 504, statusText: "Offline resource unavailable" });
    }
  })());
});
