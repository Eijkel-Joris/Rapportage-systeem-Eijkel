"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { laadPakket } from "@/lib/veld/wachtrij";

/** Laadt bij verbinding de gegevens van alle eigen projecten in IndexedDB, voor offline registreren. */
export function PakketLader({ projectIds }: { projectIds: string[] }) {
  const sleutel = projectIds.join(",");
  useEffect(() => {
    if (!navigator.onLine || !sleutel) return;
    const supabase = createClient();
    void Promise.allSettled(sleutel.split(",").map((id) => laadPakket(supabase, id)));
  }, [sleutel]);
  return null;
}
