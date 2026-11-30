"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Papa from "papaparse";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { Alert } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { IMPORT_VELDEN, raadKolommen, rijenNaarPosten, type ImportVeld, type KolomKoppeling } from "@/lib/import/posten";
import { formatAantal, formatBedrag } from "@/lib/berekeningen/voortgang";
import { importeerPosten } from "./acties";

async function leesBestand(bestand: File): Promise<unknown[][]> {
  if (/\.(xlsx|xlsm)$/i.test(bestand.name)) {
    const { default: readXlsxFile } = await import("read-excel-file/browser");
    const bladen = await readXlsxFile(bestand);
    return (Array.isArray(bladen[0]?.data) ? bladen[0].data : bladen) as unknown[][];
  }
  const tekst = await bestand.text();
  const r = Papa.parse<string[]>(tekst, { skipEmptyLines: "greedy", delimitersToGuess: [";", ",", "\t", "|"] });
  return r.data;
}

export function ImportPosten({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [rijen, setRijen] = useState<unknown[][] | null>(null);
  const [bestandsnaam, setBestandsnaam] = useState("");
  const [koprij, setKoprij] = useState(0);
  const [koppeling, setKoppeling] = useState<KolomKoppeling>({});
  const [bezig, setBezig] = useState(false);

  const koppen = useMemo(() => (rijen?.[koprij] ?? []).map((k, i) => String(k ?? `Kolom ${i + 1}`)), [rijen, koprij]);
  const resultaat = useMemo(
    () => (rijen ? rijenNaarPosten(rijen.slice(koprij + 1), koppeling, koprij + 1) : null),
    [rijen, koprij, koppeling],
  );

  async function kies(bestand: File | undefined) {
    if (!bestand) return;
    try {
      const data = await leesBestand(bestand);
      // Eerste rij met ≥ 3 gevulde cellen is waarschijnlijk de koprij.
      const kop = Math.max(0, data.findIndex((r) => r.filter((c) => String(c ?? "").trim()).length >= 3));
      setRijen(data);
      setBestandsnaam(bestand.name);
      setKoprij(kop);
      setKoppeling(raadKolommen((data[kop] ?? []).map((k) => String(k ?? ""))));
    } catch (e) {
      toast.error(`Bestand kon niet worden gelezen: ${(e as Error).message}`);
    }
  }

  async function importeer() {
    if (!resultaat?.posten.length) return;
    setBezig(true);
    const r = await importeerPosten(projectId, resultaat.posten);
    setBezig(false);
    if (!r.ok) return void toast.error(r.fout);
    toast.success(r.melding);
    setRijen(null);
    router.refresh();
  }

  const verplicht: ImportVeld[] = ["code", "omschrijving", "eenheid", "hoeveelheid"];
  const compleet = verplicht.every((v) => koppeling[v] !== undefined);

  return (
    <div className="grid gap-4">
      <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-md border px-4 text-sm font-medium shadow-xs hover:bg-accent">
        <Upload className="size-4" aria-hidden /> Kies een Excel- of CSV-bestand
        <input type="file" accept=".xlsx,.xlsm,.csv,.txt" className="sr-only" data-testid="import-bestand" onChange={(e) => void kies(e.target.files?.[0])} />
      </label>
      {rijen && (
        <>
          <p className="text-sm">
            <strong>{bestandsnaam}</strong>: {rijen.length} rijen gelezen. Controleer de kolomkoppeling.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="grid gap-1 text-sm">
              Koprij
              <NativeSelect value={koprij} onChange={(e) => setKoprij(Number(e.target.value))}>
                {rijen.slice(0, 15).map((r, i) => (
                  <option key={i} value={i}>
                    Rij {i + 1}: {r.slice(0, 3).map(String).join(" | ").slice(0, 40)}
                  </option>
                ))}
              </NativeSelect>
            </label>
            {(Object.keys(IMPORT_VELDEN) as ImportVeld[]).map((veld) => (
              <label key={veld} className="grid gap-1 text-sm">
                {IMPORT_VELDEN[veld]}
                {verplicht.includes(veld) && " *"}
                <NativeSelect
                  aria-label={`Kolom voor ${IMPORT_VELDEN[veld]}`}
                  value={koppeling[veld] ?? ""}
                  onChange={(e) =>
                    setKoppeling((k) => {
                      const n = { ...k };
                      if (e.target.value === "") delete n[veld];
                      else n[veld] = Number(e.target.value);
                      return n;
                    })
                  }
                >
                  <option value="">– niet importeren –</option>
                  {koppen.map((k, i) => (
                    <option key={i} value={i}>
                      {k}
                    </option>
                  ))}
                </NativeSelect>
              </label>
            ))}
          </div>
          {resultaat && compleet && (
            <>
              {resultaat.fouten.length > 0 && (
                <Alert variant="destructive">
                  <p className="font-medium">{resultaat.fouten.length} rij(en) worden niet geïmporteerd:</p>
                  <ul className="list-inside list-disc">
                    {resultaat.fouten.slice(0, 10).map((f) => (
                      <li key={f.rij}>
                        Rij {f.rij}: {f.melding}
                      </li>
                    ))}
                  </ul>
                </Alert>
              )}
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Omschrijving</TableHead>
                    <TableHead className="text-right">Hoeveelheid</TableHead>
                    <TableHead>Eenheid</TableHead>
                    <TableHead className="text-right">Prijs</TableHead>
                    <TableHead>Fase</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {resultaat.posten.slice(0, 8).map((p) => (
                    <TableRow key={p.code}>
                      <TableCell className="font-mono">{p.code}</TableCell>
                      <TableCell>{p.omschrijving}</TableCell>
                      <TableCell className="text-right">{formatAantal(p.begrote_hoeveelheid, 3)}</TableCell>
                      <TableCell>{p.eenheid}</TableCell>
                      <TableCell className="text-right">{formatBedrag(p.eenheidsprijs)}</TableCell>
                      <TableCell>{p.fase}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <p className="text-sm text-muted-foreground">
                {resultaat.posten.length} posten klaar om te importeren{resultaat.overgeslagen > 0 && `, ${resultaat.overgeslagen} lege of hoofdstukregels overgeslagen`}. Bestaande codes
                worden bijgewerkt.
              </p>
              <div className="flex gap-2">
                <Button onClick={() => void importeer()} disabled={bezig || resultaat.posten.length === 0}>
                  {bezig ? "Importeren…" : `Importeer ${resultaat.posten.length} posten`}
                </Button>
                <Button variant="ghost" onClick={() => setRijen(null)}>
                  Annuleren
                </Button>
              </div>
            </>
          )}
          {!compleet && <p className="text-sm text-amber-800">Koppel minimaal code, omschrijving, eenheid en hoeveelheid.</p>}
        </>
      )}
    </div>
  );
}
