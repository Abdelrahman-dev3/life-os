/*
 * Template rendered by PwaController: the version and precache list come from the Vite manifest.
 * Three caches: static assets (per version), the app shell, and the last read of the user's own data.
 */
const VERSION = "__VERSION__";
const PRECACHE = "__PRECACHE__";
const STATIC_CACHE = `life-os-static-${VERSION}`;
const DATA_CACHE = "life-os-data";
const SHELL_URL = "/app";
const NETWORK_TIMEOUT_MS = 4000;

// Private reads that stay available offline. Admin data, exports and the assistant are never stored.
const OFFLINE_DATA = /^\/api\/v1\/(auth\/me|dashboard|analytics|tasks|life|life\/summary|plans|projects|team|workspace\/records|workspace\/entitlements|subscription|preferences|notifications|examples|support)$/;

self.addEventListener("install", event => {
  event.waitUntil(caches.open(STATIC_CACHE).then(cache => cache.addAll([...PRECACHE, SHELL_URL].map(url => new Request(url, { cache: "reload" })))));
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("life-os-static-") && key !== STATIC_CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", event => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname === "/sw.js") return;

  if (request.mode === "navigate") event.respondWith(navigate(request));
  else if (url.pathname.startsWith("/api/")) {
    if (OFFLINE_DATA.test(url.pathname)) event.respondWith(readData(event));
  } else if (url.pathname.startsWith("/build/") || PRECACHE.includes(url.pathname)) event.respondWith(staticAsset(request));
});

async function navigate(request) {
  const cache = await caches.open(STATIC_CACHE);
  try {
    const response = await withTimeout(fetch(request));
    if (response.status < 500) return response;
  } catch { /* offline or too slow: use the stored shell */ }
  return (await cache.match(SHELL_URL)) ?? (await cache.match("/offline.html")) ?? Response.error();
}

async function staticAsset(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

async function readData(event) {
  const { request } = event;
  // The page sends the signed-in account's id, so one account never reads another's copy.
  const account = request.headers.get("X-Life-Account") ?? "";
  const key = new URL(request.url);
  key.searchParams.set("__account", new URL(request.url).pathname === "/api/v1/auth/me" ? "" : account);
  try {
    const response = await fetch(request);
    if (response.ok) event.waitUntil(storeData(key.href, response.clone(), request));
    return response;
  } catch (error) {
    const cached = await (await caches.open(DATA_CACHE)).match(key.href);
    if (!cached) throw error;
    const headers = new Headers(cached.headers);
    headers.set("X-Life-Offline", "1");
    return new Response(await cached.blob(), { status: 200, headers });
  }
}

async function storeData(key, response, request) {
  // A read that started before sign-out must not bring the data back after it was cleared.
  const epoch = request.headers.get("X-Life-Epoch");
  const cache = await caches.open(DATA_CACHE);
  const current = await cache.match("/__life-epoch");
  if (epoch === null || (current && (await current.text()) !== epoch)) return;
  await cache.put(key, response);
}

function withTimeout(promise) {
  return Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), NETWORK_TIMEOUT_MS))]);
}
