// Offline reading for the website copy. Newest book when online, the saved copy when offline or slow.
const STORE = "llm-textbook";
const FILES = ["./", "icon.png", "manifest.webmanifest"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(STORE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const key = e.request.mode === "navigate" ? new URL("./", self.registration.scope).href : url.origin + url.pathname;
  const saved = caches.open(STORE).then((c) => c.match(key));
  const fresh = fetch(key, { cache: "no-cache" }).then(async (r) => {
    if (r.ok) await (await caches.open(STORE)).put(key, r.clone());
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith((async () => {
    const copy = await saved;
    if (!copy) return fresh;
    const wait = new Promise((done) => setTimeout(() => done(copy), 2500));
    return Promise.race([fresh.then((r) => (r.ok ? r : copy)).catch(() => copy), wait]);
  })());
});
