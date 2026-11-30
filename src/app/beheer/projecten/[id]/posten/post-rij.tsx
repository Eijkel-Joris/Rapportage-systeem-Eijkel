"use client";

import { Fragment, useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Pencil, Trash2 } from "lucide-react";
import { bewaarPost, verwijderPost } from "./acties";
import { formatAantal, formatBedrag, formatProcent, percentage, postSignaal } from "@/lib/berekeningen/voortgang";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import type { ActieResultaat } from "@/lib/auth";

export interface PostWaarden {
  code: string;
  omschrijving: string;
  eenheid: string;
  begrote_hoeveelheid: number;
  eenheidsprijs: number | null;
  fase: string | null;
  deelgebied: string | null;
}

const nl = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(n).replace(".", ","));

/** Formulier voor een nieuwe of bestaande post (inline). */
export function PostFormulier({
  actie,
  waarden,
  eenheden,
  onKlaar,
  knop,
}: {
  actie: (vorige: ActieResultaat | null, fd: FormData) => Promise<ActieResultaat>;
  waarden?: PostWaarden;
  eenheden: { code: string; symbool: string }[];
  onKlaar?: () => void;
  knop: string;
}) {
  const [r, verstuur, bezig] = useActionState(actie, null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (r?.ok) {
      toast.success(r.melding ?? "Opgeslagen");
      if (!waarden) formRef.current?.reset();
      onKlaar?.();
    } else if (r && !r.ok) toast.error(r.fout);
  }, [r, onKlaar, waarden]);
  return (
    <form ref={formRef} action={verstuur} className="grid grid-cols-2 gap-2 md:grid-cols-[7rem_1fr_6rem_6rem_7rem_8rem_auto]">
      <Input name="code" aria-label="Code" placeholder="Code" defaultValue={waarden?.code} required />
      <Input name="omschrijving" aria-label="Omschrijving" placeholder="Omschrijving" defaultValue={waarden?.omschrijving} required className="col-span-2 md:col-span-1" />
      <Input name="begrote_hoeveelheid" aria-label="Begrote hoeveelheid" placeholder="Hoev." inputMode="decimal" defaultValue={nl(waarden?.begrote_hoeveelheid)} required />
      <NativeSelect name="eenheid" aria-label="Eenheid" defaultValue={waarden?.eenheid ?? "m2"}>
        {eenheden.map((e) => (
          <option key={e.code} value={e.code}>
            {e.symbool}
          </option>
        ))}
      </NativeSelect>
      <Input name="eenheidsprijs" aria-label="Eenheidsprijs" placeholder="€ / eenh." inputMode="decimal" defaultValue={nl(waarden?.eenheidsprijs)} />
      <Input name="fase" aria-label="Fase" placeholder="Fase" defaultValue={waarden?.fase ?? ""} />
      <input type="hidden" name="deelgebied" value={waarden?.deelgebied ?? ""} />
      <Button type="submit" disabled={bezig}>
        {bezig ? "…" : knop}
      </Button>
    </form>
  );
}

export interface PostRegel extends PostWaarden {
  post_id: string;
  goedgekeurd: number;
  ingediend: number;
}

/** Postentabel met voortgang, signalen en inline bewerken. */
export function PostenTabel({
  projectId,
  posten,
  eenheden,
}: {
  projectId: string;
  posten: PostRegel[];
  eenheden: { code: string; symbool: string }[];
}) {
  const [bewerk, setBewerk] = useState<string | null>(null);
  const symbool = (c: string) => eenheden.find((e) => e.code === c)?.symbool ?? c;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm" data-testid="posten-tabel">
        <thead>
          <tr className="border-b text-left">
            <th className="p-2">Code</th>
            <th className="p-2">Omschrijving</th>
            <th className="p-2 text-right">Begroot</th>
            <th className="p-2 text-right">Goedgekeurd</th>
            <th className="p-2 text-right">Ingediend</th>
            <th className="p-2 text-right">%</th>
            <th className="p-2 text-right">Prijs</th>
            <th className="p-2 text-right">Waarde uitgevoerd</th>
            <th className="p-2" />
          </tr>
        </thead>
        <tbody>
          {posten.map((p, i) => {
            const kop = i === 0 || posten[i - 1].fase !== p.fase ? p.fase || "Overig" : null;
            const pct = percentage(p.goedgekeurd, p.begrote_hoeveelheid);
            const signaal = postSignaal(p.goedgekeurd + p.ingediend, p.begrote_hoeveelheid);
            return (
              <Fragment key={p.post_id}>
                {kop && (
                  <tr className="bg-muted/60">
                    <td colSpan={9} className="p-2 font-semibold">{kop}</td>
                  </tr>
                )}
                {bewerk === p.post_id ? (
                  <tr className="border-b">
                    <td colSpan={9} className="p-2">
                      <PostFormulier actie={bewaarPost.bind(null, projectId, p.post_id)} waarden={p} eenheden={eenheden} onKlaar={() => setBewerk(null)} knop="Opslaan" />
                    </td>
                  </tr>
                ) : (
                  <tr className="border-b hover:bg-muted/40" data-testid={`post-${p.code}`}>
                    <td className="p-2 font-mono">{p.code}</td>
                    <td className="p-2">{p.omschrijving}</td>
                    <td className="p-2 text-right whitespace-nowrap">{formatAantal(p.begrote_hoeveelheid)} {symbool(p.eenheid)}</td>
                    <td className="p-2 text-right">{formatAantal(p.goedgekeurd)}</td>
                    <td className="p-2 text-right text-muted-foreground">{p.ingediend ? formatAantal(p.ingediend) : "–"}</td>
                    <td className="p-2 text-right">
                      <span className={signaal === "overschreden" ? "rounded bg-red-100 px-1 font-semibold text-red-800" : ""} title={signaal === "overschreden" ? "Meer dan 10% boven begroting" : undefined}>
                        {formatProcent(pct)}
                      </span>
                    </td>
                    <td className="p-2 text-right whitespace-nowrap">{formatBedrag(p.eenheidsprijs)}</td>
                    <td className="p-2 text-right whitespace-nowrap">{p.eenheidsprijs !== null ? formatBedrag(p.goedgekeurd * p.eenheidsprijs) : "–"}</td>
                    <td className="p-2 text-right whitespace-nowrap">
                      <Button variant="ghost" size="sm" aria-label={`Bewerk ${p.code}`} onClick={() => setBewerk(p.post_id)}>
                        <Pencil className="size-4" aria-hidden />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Verwijder ${p.code}`}
                        onClick={async () => {
                          if (!window.confirm(`Post ${p.code} verwijderen?`)) return;
                          const r = await verwijderPost(projectId, p.post_id);
                          if (r.ok) toast.success(r.melding ?? "Verwijderd");
                          else toast.error(r.fout);
                        }}
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </Button>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function NieuwePost({ projectId, eenheden }: { projectId: string; eenheden: { code: string; symbool: string }[] }) {
  return <PostFormulier actie={bewaarPost.bind(null, projectId, null)} eenheden={eenheden} knop="Toevoegen" />;
}
