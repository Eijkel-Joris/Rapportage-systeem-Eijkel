"use client";

import { useEffect } from "react";

/**
 * Registreert de service worker (alleen in productie, of met NEXT_PUBLIC_SW=1) en laat de opgegeven
 * pagina's voorladen zodat ze offline te openen zijn.
 */
export function SwRegistratie({ warm = [] }: { warm?: string[] }) {
  const sleutel = warm.join("|");
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_SW !== "1") return;
    let actief = true;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).then(async () => {
      const reg = await navigator.serviceWorker.ready;
      if (actief && navigator.onLine && sleutel) {
        reg.active?.postMessage({ type: "warm", urls: ["/veld", ...sleutel.split("|")] });
      }
    });
    return () => {
      actief = false;
    };
  }, [sleutel]);
  return null;
}
