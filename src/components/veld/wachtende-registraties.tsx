"use client";

import Link from "next/link";
import { CloudOff, TriangleAlert } from "lucide-react";
import { formatDatum } from "@/lib/utils";
import { verwijderUitWachtrij } from "@/lib/veld/wachtrij";
import { useWachtrij } from "./gebruik-wachtrij";

/** Registraties van dit project die nog op de telefoon staan (niet verzonden of geweigerd). */
export function WachtendeRegistraties({ projectId }: { projectId: string }) {
  const { registraties } = useWachtrij({ autoSync: false });
  const hier = registraties.filter((r) => r.payload.project_id === projectId);
  if (hier.length === 0) return null;
  return (
    <ul className="grid gap-2" data-testid="wachtende-registraties">
      {hier.map((r) => (
        <li key={r.client_id} className={r.status === "fout" ? "rounded-xl border-2 border-red-400 bg-red-50 p-3" : "rounded-xl border-2 border-dashed border-amber-500 bg-amber-50 p-3"}>
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-medium">
              {r.status === "fout" ? <TriangleAlert className="size-5 text-red-700" aria-hidden /> : <CloudOff className="size-5" aria-hidden />}
              {formatDatum(r.payload.datum)} · {r.status === "fout" ? "niet verzonden" : "wacht op verbinding"}
            </span>
            <Link href={`/veld/project/${projectId}/registratie#client=${r.client_id}`} className="min-h-11 content-center underline">
              Wijzigen
            </Link>
          </div>
          {r.fout && (
            <div className="mt-2 text-sm text-red-900">
              <p>{r.fout}</p>
              <button
                type="button"
                className="mt-1 min-h-11 underline"
                onClick={() => {
                  if (window.confirm("Deze registratie van je telefoon verwijderen?")) void verwijderUitWachtrij(r.client_id);
                }}
              >
                Verwijderen van telefoon
              </button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
