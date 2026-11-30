"use client";

import { CloudOff, CloudUpload, RefreshCw, TriangleAlert } from "lucide-react";
import { useWachtrij } from "./gebruik-wachtrij";

/** Altijd zichtbare balk met de sync-status van de veld-app. */
export function SyncStatus() {
  const { online, registraties, fotos, bezig, syncNu } = useWachtrij();
  const wachtReg = registraties.filter((r) => r.status === "wachtend").length;
  const wachtFoto = fotos.filter((f) => f.status === "wachtend").length;
  const fouten = registraties.filter((r) => r.status === "fout").length + fotos.filter((f) => f.status === "fout").length;

  if (online && wachtReg + wachtFoto + fouten === 0) {
    return null;
  }

  const delen = [
    wachtReg > 0 && `${wachtReg} ${wachtReg === 1 ? "registratie wacht" : "registraties wachten"}`,
    wachtFoto > 0 && `${wachtFoto} ${wachtFoto === 1 ? "foto wacht" : "foto's wachten"}`,
  ].filter(Boolean);

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="sync-status"
      className={
        fouten > 0
          ? "flex items-center gap-2 bg-red-700 px-4 py-2 text-sm font-medium text-white"
          : online
            ? "flex items-center gap-2 bg-amber-300 px-4 py-2 text-sm font-medium text-amber-950"
            : "flex items-center gap-2 bg-neutral-800 px-4 py-2 text-sm font-medium text-white"
      }
    >
      {fouten > 0 ? <TriangleAlert className="size-5 shrink-0" aria-hidden /> : online ? <CloudUpload className="size-5 shrink-0" aria-hidden /> : <CloudOff className="size-5 shrink-0" aria-hidden />}
      <span className="flex-1">
        {!online && "Geen verbinding. "}
        {delen.length > 0 && `${delen.join(" en ")} op verbinding.`}
        {fouten > 0 && ` ${fouten} niet verzonden – zie Mijn registraties.`}
        {!online && delen.length === 0 && fouten === 0 && "Je kunt gewoon doorwerken; alles wordt later verzonden."}
      </span>
      {online && (
        <button
          type="button"
          onClick={() => void syncNu()}
          disabled={bezig}
          className="flex min-h-11 items-center gap-1 rounded px-2 underline disabled:opacity-60"
        >
          <RefreshCw className={bezig ? "size-4 animate-spin" : "size-4"} aria-hidden />
          {bezig ? "Bezig…" : "Nu verzenden"}
        </button>
      )}
    </div>
  );
}
