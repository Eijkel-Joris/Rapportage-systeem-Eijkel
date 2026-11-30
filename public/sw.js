/* Eijkelboom veld-app service worker: offline openen van /veld + caching van statische bestanden.
 * Gegevens (registraties, foto's) staan niet hier maar in IndexedDB (src/lib/veld/wachtrij.ts). */
const VERSIE = "v1";
const STATISCH = `statisch-${VERSIE}`;
const PAGINAS = `paginas-${VERSIE}`;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (![STATISCH, PAGINAS].includes(k)) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
});

const isStatisch = (url) => url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/");
const isVeld = (url) => url.pathname === "/veld" || url.pathname.startsWith("/veld/");
const isRsc = (req) => req.headers.get("RSC") === "1" || new URL(req.url).searchParams.has("_rsc");

/** Cachesleutel: RSC-payload en HTML apart, zonder de wisselende _rsc-parameter. */
function sleutel(req) {
  const url = new URL(req.url);
  url.searchParams.delete("_rsc");
  if (isRsc(req)) url.searchParams.set("__rsc", "1");
  return url.toString();
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (isStatisch(url)) {
    event.respondWith(
      caches.open(STATISCH).then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) c.put(req, res.clone());
        return res;
      }),
    );
    return;
  }

  if (isVeld(url) && (req.mode === "navigate" || isRsc(req))) {
    event.respondWith(
      (async () => {
        const c = await caches.open(PAGINAS);
        try {
          const res = await fetch(req);
          // Alleen geslaagde, niet-doorgestuurde antwoorden bewaren (geen inlogpagina in de cache).
          if (res.ok && !res.redirected) c.put(sleutel(req), res.clone());
          return res;
        } catch (e) {
          const hit = await c.match(sleutel(req));
          if (hit) return hit;
          if (req.mode === "navigate") {
            const start = await c.match(new URL("/veld", self.location.origin).toString());
            if (start) return start;
          }
          throw e;
        }
      })(),
    );
  }
});

/** Voorladen: pagina's ophalen, bewaren en de scripts/stylesheets daarin meteen cachen. */
self.addEventListener("message", (event) => {
  if (event.data?.type !== "warm") return;
  event.waitUntil(
    (async () => {
      const paginas = await caches.open(PAGINAS);
      const statisch = await caches.open(STATISCH);
      for (const pad of event.data.urls ?? []) {
        try {
          const url = new URL(pad, self.location.origin).toString();
          const res = await fetch(url, { credentials: "include" });
          if (!res.ok || res.redirected) continue;
          const html = await res.clone().text();
          await paginas.put(url, res);
          const assets = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)].map((m) => m[1]);
          await Promise.all(
            [...new Set(assets)].map(async (a) => {
              if (await statisch.match(a)) return;
              const r = await fetch(a);
              if (r.ok) await statisch.put(a, r);
            }),
          );
        } catch {
          /* offline of fout: volgende keer opnieuw */
        }
      }
      event.source?.postMessage({ type: "gewarmd" });
    })(),
  );
});
