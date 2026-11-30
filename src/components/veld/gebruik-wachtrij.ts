"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";
import { opWachtrijWijziging, synchroniseer, wachtrijOverzicht, type SyncResultaat } from "@/lib/veld/wachtrij";
import type { WachtendeFoto, WachtendeRegistratie } from "@/lib/veld/types";

function abonneerOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

export function useOnline() {
  return useSyncExternalStore(abonneerOnline, () => navigator.onLine, () => true);
}

/** Wachtrijstatus + automatisch synchroniseren (bij laden, bij weer online en elke minuut). */
export function useWachtrij({ autoSync = true }: { autoSync?: boolean } = {}) {
  const online = useOnline();
  const [registraties, setRegistraties] = useState<WachtendeRegistratie[]>([]);
  const [fotos, setFotos] = useState<WachtendeFoto[]>([]);
  const [bezig, setBezig] = useState(false);
  const [laatste, setLaatste] = useState<SyncResultaat | null>(null);

  const ververs = useCallback(async () => {
    const o = await wachtrijOverzicht();
    setRegistraties(o.registraties);
    setFotos(o.fotos);
  }, []);

  const syncNu = useCallback(async () => {
    if (!navigator.onLine) return;
    setBezig(true);
    try {
      setLaatste(await synchroniseer(createClient()));
    } finally {
      setBezig(false);
      await ververs();
    }
  }, [ververs]);

  useEffect(() => {
    let actief = true;
    wachtrijOverzicht().then((o) => {
      if (!actief) return;
      setRegistraties(o.registraties);
      setFotos(o.fotos);
    });
    const stop = opWachtrijWijziging(() => void ververs());
    return () => {
      actief = false;
      stop();
    };
  }, [ververs]);

  useEffect(() => {
    if (!autoSync || !online) return;
    const eerst = setTimeout(() => void syncNu(), 0);
    const t = setInterval(() => void syncNu(), 60_000);
    return () => {
      clearTimeout(eerst);
      clearInterval(t);
    };
  }, [autoSync, online, syncNu]);

  return { online, registraties, fotos, bezig, laatste, syncNu, ververs };
}
