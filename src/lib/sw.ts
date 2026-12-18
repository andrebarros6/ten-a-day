/* The service worker served at /sw.js (src/app/sw.js/route.ts): it lets the installed app open
   with no signal. On install it saves every page, then every script, style and font those pages
   use, found by reading them, so it works with whatever file names the build produced. User data
   lives in localStorage and is never in this copy.

   Pages: network first, the saved copy when offline, so an online visit always gets the latest
   deploy. Hashed files under /_next/static/: the saved copy first, as their names change when
   their content does. A new deploy changes `version`, the browser installs the new worker, and
   the old copy is deleted. */

/** Small files the home screen app wants besides the pages. */
export const EXTRAS = ["/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", "/apple-touch-icon.png", "/icon.svg", "/favicon.ico"];

/** `/_next/static/...` addresses in a page or stylesheet, without duplicates. */
const REF = /\/_next\/static\/[^"'\s\\)?#]+/g;

export function assetRefs(text: string): string[] {
  return [...new Set(text.match(REF) ?? [])];
}

export function serviceWorker(version: string, urls: string[]): string {
  return `/* Uberman service worker, from src/lib/sw.ts. */
const CACHE = "uberman-${version}";
const URLS = ${JSON.stringify(urls)};
const refs = (text) => [...new Set(text.match(${REF.toString()}) || [])];

async function saveAll() {
  const cache = await caches.open(CACHE);
  const seen = new Set();
  async function save(url) {
    if (seen.has(url)) return;
    seen.add(url);
    try {
      const res = await fetch(url, { cache: "no-cache" });
      if (!res.ok) return;
      await cache.put(url, res.clone());
      if (/html|css/.test(res.headers.get("content-type") || "")) await Promise.all(refs(await res.text()).map(save));
    } catch {
      // One missing file must not stop the rest being saved.
    }
  }
  await Promise.all(URLS.map(save));
}

self.addEventListener("install", (e) => {
  e.waitUntil(saveAll().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("uberman-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok && res.type === "basic") cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = (await cache.match(req, { ignoreSearch: true, ignoreVary: true })) ||
      (req.mode === "navigate" ? await cache.match("/") : undefined);
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(req) {
  const hit = await caches.match(req, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
  return res;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  // Only this site's own GETs; analytics (/_vercel/) and other sites go straight to the network.
  if (req.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/_vercel/")) return;
  e.respondWith(url.pathname.startsWith("/_next/static/") ? cacheFirst(req) : networkFirst(req));
});
`;
}
