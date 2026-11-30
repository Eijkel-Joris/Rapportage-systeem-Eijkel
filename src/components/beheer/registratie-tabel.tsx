"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { keurGoed } from "@/app/beheer/registraties/acties";
import { REGISTRATIE_STATUS_LABEL, REGISTRATIE_STATUS_STIJL } from "@/lib/labels";
import { formatAantal } from "@/lib/berekeningen/voortgang";
import { formatDatum } from "@/lib/utils";

export interface RegistratieRij {
  id: string;
  datum: string;
  status: keyof typeof REGISTRATIE_STATUS_LABEL;
  notitie: string | null;
  project: { id: string; nummer: string; naam: string } | null;
  gebruiker: { naam: string } | null;
  uren: number;
  regels: number;
  fotos: number;
}

export function RegistratieTabel({ rijen, toonProject = true }: { rijen: RegistratieRij[]; toonProject?: boolean }) {
  const [selectie, setSelectie] = useState<Set<string>>(new Set());
  const [bezig, start] = useTransition();
  const goedTeKeuren = rijen.filter((r) => r.status === "ingediend" || r.status === "concept");
  const alles = goedTeKeuren.length > 0 && goedTeKeuren.every((r) => selectie.has(r.id));

  function wissel(id: string) {
    setSelectie((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  return (
    <div className="grid gap-3">
      {goedTeKeuren.length > 0 && (
        <div className="flex items-center gap-3">
          <Button
            disabled={selectie.size === 0 || bezig}
            onClick={() =>
              start(async () => {
                const r = await keurGoed([...selectie]);
                if (r.ok) {
                  toast.success(r.melding);
                  setSelectie(new Set());
                } else toast.error(r.fout);
              })
            }
          >
            {bezig ? "Bezig…" : `Goedkeuren (${selectie.size})`}
          </Button>
          <span className="text-sm text-muted-foreground">{goedTeKeuren.length} wachten op goedkeuring</span>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm" data-testid="registratie-tabel">
          <thead>
            <tr className="border-b text-left">
              <th className="w-10 p-2">
                <input
                  type="checkbox"
                  aria-label="Alles selecteren"
                  className="size-5"
                  checked={alles}
                  disabled={goedTeKeuren.length === 0}
                  onChange={() => setSelectie(alles ? new Set() : new Set(goedTeKeuren.map((r) => r.id)))}
                />
              </th>
              <th className="p-2">Datum</th>
              {toonProject && <th className="p-2">Project</th>}
              <th className="p-2">Door</th>
              <th className="p-2 text-right">Uren</th>
              <th className="p-2 text-right">Regels</th>
              <th className="p-2 text-right">Foto&apos;s</th>
              <th className="p-2">Notitie</th>
              <th className="p-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {rijen.map((r) => (
              <tr key={r.id} className="border-b hover:bg-muted/40">
                <td className="p-2">
                  {(r.status === "ingediend" || r.status === "concept") && (
                    <input type="checkbox" aria-label={`Selecteer ${formatDatum(r.datum)}`} className="size-5" checked={selectie.has(r.id)} onChange={() => wissel(r.id)} />
                  )}
                </td>
                <td className="p-2 whitespace-nowrap">
                  <Link href={`/beheer/registraties/${r.id}`} className="font-medium underline-offset-4 hover:underline">
                    {formatDatum(r.datum)}
                  </Link>
                </td>
                {toonProject && (
                  <td className="p-2">
                    <span className="font-mono text-xs">{r.project?.nummer}</span> {r.project?.naam}
                  </td>
                )}
                <td className="p-2">{r.gebruiker?.naam}</td>
                <td className="p-2 text-right">{formatAantal(r.uren)}</td>
                <td className="p-2 text-right">{r.regels}</td>
                <td className="p-2 text-right">{r.fotos}</td>
                <td className="max-w-64 truncate p-2 text-muted-foreground">{r.notitie}</td>
                <td className="p-2">
                  <Badge variant={REGISTRATIE_STATUS_STIJL[r.status]}>{REGISTRATIE_STATUS_LABEL[r.status]}</Badge>
                </td>
              </tr>
            ))}
            {rijen.length === 0 && (
              <tr>
                <td colSpan={9} className="p-4 text-center text-muted-foreground">
                  Geen registraties.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
