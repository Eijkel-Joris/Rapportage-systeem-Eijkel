import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { ActieFormulier, ActieKnop, Veld } from "@/components/actie-formulier";
import { BEELDKWALITEITEN } from "@/lib/labels";
import { formatAantal, formatBedrag } from "@/lib/berekeningen/voortgang";
import { geplandAantal, MAAND_KORT, maandenTekst, planningStatus } from "@/lib/berekeningen/planning";
import { bewaarContract, bewaarGebied, bewaarWerkzaamheid, verwijderWerkzaamheid, wijzigGebiedNiveau } from "../domein-acties";

const STATUS_STIJL = { achter: "bg-red-100 text-red-900", op_schema: "bg-green-100 text-green-900", voor: "bg-blue-100 text-blue-900", niet_gepland: "" };
const STATUS_TEKST = { achter: "Achter", op_schema: "Op schema", voor: "Voor", niet_gepland: "–" };

export default async function OnderhoudPagina({ params }: PageProps<"/beheer/projecten/[id]/onderhoud">) {
  const { id } = await params;
  const supabase = await createClient();
  const [contract, gebieden, werkzaamheden, prijzen, uitvoering, eenheden] = await Promise.all([
    supabase.from("onderhoud_contracten").select("*").eq("project_id", id).maybeSingle(),
    supabase.from("onderhoud_gebieden").select("*").eq("project_id", id).order("volgorde").order("code"),
    supabase.from("onderhoud_werkzaamheden").select("*").eq("project_id", id).eq("actief", true).order("volgorde").order("code"),
    supabase.from("onderhoud_werkzaamheid_prijzen").select("werkzaamheid_id, prijs_per_keer"),
    supabase.from("onderhoud_uitvoering_per_maand").select("werkzaamheid_id, maand, goedgekeurd_keer, ingediend_keer").eq("project_id", id),
    supabase.from("eenheden").select("code, symbool").order("volgorde"),
  ]);
  const vandaag = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" }).format(new Date());
  const jaarStart = `${vandaag.slice(0, 4)}-01-01`;
  const van = contract.data && contract.data.startdatum > jaarStart ? contract.data.startdatum : jaarStart;
  const prijs = new Map((prijzen.data ?? []).map((p) => [p.werkzaamheid_id, Number(p.prijs_per_keer)]));
  const gebiedNaam = new Map((gebieden.data ?? []).map((g) => [g.id, g.naam]));

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Contract</CardTitle>
        </CardHeader>
        <CardContent>
          <ActieFormulier actie={bewaarContract.bind(null, id)}>
            <div className="grid gap-4 md:grid-cols-4">
              <Veld label="Contractnummer" htmlFor="c-nr">
                <Input id="c-nr" name="contractnummer" defaultValue={contract.data?.contractnummer ?? ""} />
              </Veld>
              <Veld label="Start" htmlFor="c-start">
                <Input id="c-start" name="startdatum" type="date" defaultValue={contract.data?.startdatum ?? ""} required />
              </Veld>
              <Veld label="Einde" htmlFor="c-eind">
                <Input id="c-eind" name="einddatum" type="date" defaultValue={contract.data?.einddatum ?? ""} required />
              </Veld>
              <Veld label="Omschrijving" htmlFor="c-oms">
                <Input id="c-oms" name="omschrijving" defaultValue={contract.data?.omschrijving ?? ""} />
              </Veld>
            </div>
          </ActieFormulier>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Gebieden en beeldkwaliteit (CROW)</CardTitle>
          <CardDescription>Afgesproken beheerniveau per gebied: A+ (zeer hoog) t/m D (zeer laag).</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="p-2">Code</th>
                <th className="p-2">Naam</th>
                <th className="p-2 text-right">Oppervlakte</th>
                <th className="p-2">Niveau</th>
              </tr>
            </thead>
            <tbody>
              {(gebieden.data ?? []).map((g) => (
                <tr key={g.id} className="border-b">
                  <td className="p-2 font-mono">{g.code}</td>
                  <td className="p-2">{g.naam}</td>
                  <td className="p-2 text-right">{g.oppervlakte_m2 ? `${formatAantal(Number(g.oppervlakte_m2), 0)} m²` : "–"}</td>
                  <td className="flex gap-1 p-2">
                    {BEELDKWALITEITEN.map((k) =>
                      k === g.beeldkwaliteit ? (
                        <span key={k} className="flex h-9 min-w-9 items-center justify-center rounded-md bg-primary px-2 font-semibold text-primary-foreground">{k}</span>
                      ) : (
                        <ActieKnop key={k} actie={wijzigGebiedNiveau.bind(null, id, g.id, k)} variant="ghost">
                          {k}
                        </ActieKnop>
                      ),
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <ActieFormulier actie={bewaarGebied.bind(null, id)} knop="Gebied toevoegen" resetBijSucces>
            <div className="grid gap-2 md:grid-cols-[6rem_1fr_8rem_6rem]">
              <Input name="code" placeholder="Code" aria-label="Code gebied" required />
              <Input name="naam" placeholder="Naam" aria-label="Naam gebied" required />
              <Input name="oppervlakte_m2" placeholder="m²" aria-label="Oppervlakte" inputMode="decimal" />
              <NativeSelect name="beeldkwaliteit" defaultValue="B" aria-label="Beeldkwaliteit">
                {BEELDKWALITEITEN.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </NativeSelect>
            </div>
          </ActieFormulier>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Werkzaamheden en planning {vandaag.slice(0, 4)}</CardTitle>
          <CardDescription>
            Gepland t/m vandaag (vanaf {van}) tegenover uitgevoerd. De jaarfrequentie wordt gelijk verdeeld over de gekozen maanden.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-testid="werkzaamheden-tabel">
              <thead>
                <tr className="border-b text-left">
                  <th className="p-2">Code</th>
                  <th className="p-2">Werkzaamheid</th>
                  <th className="p-2">Gebied</th>
                  <th className="p-2 text-right">Omvang</th>
                  <th className="p-2 text-right">Freq./jaar</th>
                  <th className="p-2">Maanden</th>
                  <th className="p-2 text-right">Gepland t/m nu</th>
                  <th className="p-2 text-right">Uitgevoerd</th>
                  <th className="p-2">Status</th>
                  <th className="p-2 text-right">€ / keer</th>
                  <th className="p-2" />
                </tr>
              </thead>
              <tbody>
                {(werkzaamheden.data ?? []).map((w) => {
                  const gepland = geplandAantal({ frequentie_per_jaar: Number(w.frequentie_per_jaar), maanden: w.maanden }, van, vandaag);
                  const uitgevoerd = (uitvoering.data ?? [])
                    .filter((u) => u.werkzaamheid_id === w.id && u.maand! >= jaarStart.slice(0, 7))
                    .reduce((s, u) => s + Number(u.goedgekeurd_keer ?? 0) + Number(u.ingediend_keer ?? 0), 0);
                  const status = planningStatus(gepland, uitgevoerd);
                  return (
                    <tr key={w.id} className="border-b" data-testid={`werkzaamheid-${w.code}`}>
                      <td className="p-2 font-mono">{w.code}</td>
                      <td className="p-2">{w.omschrijving}</td>
                      <td className="p-2">{w.gebied_id ? gebiedNaam.get(w.gebied_id) : "–"}</td>
                      <td className="p-2 text-right whitespace-nowrap">
                        {formatAantal(Number(w.hoeveelheid))} {w.eenheid}
                      </td>
                      <td className="p-2 text-right">{formatAantal(Number(w.frequentie_per_jaar))}</td>
                      <td className="p-2 whitespace-nowrap">{maandenTekst(w.maanden)}</td>
                      <td className="p-2 text-right">{formatAantal(gepland, 1)}</td>
                      <td className="p-2 text-right">{formatAantal(uitgevoerd)}</td>
                      <td className="p-2">
                        <span className={`rounded px-1.5 py-0.5 text-xs ${STATUS_STIJL[status]}`}>{STATUS_TEKST[status]}</span>
                      </td>
                      <td className="p-2 text-right">{formatBedrag(prijs.get(w.id))}</td>
                      <td className="p-2">
                        <ActieKnop actie={verwijderWerkzaamheid.bind(null, id, w.id)} variant="ghost" bevestiging={`${w.omschrijving} verwijderen?`}>
                          Verwijderen
                        </ActieKnop>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="rounded-lg border border-dashed p-3">
            <p className="mb-2 text-sm font-medium">Werkzaamheid toevoegen</p>
            <ActieFormulier actie={bewaarWerkzaamheid.bind(null, id, null)} knop="Toevoegen" resetBijSucces>
              <div className="grid gap-2 md:grid-cols-[6rem_1fr_10rem]">
                <Input name="code" placeholder="Code" aria-label="Code werkzaamheid" required />
                <Input name="omschrijving" placeholder="Omschrijving, bijv. Maaien gazon" aria-label="Omschrijving werkzaamheid" required />
                <NativeSelect name="gebied_id" aria-label="Gebied" defaultValue="">
                  <option value="">Geen gebied</option>
                  {(gebieden.data ?? []).map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.naam}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                <Input name="hoeveelheid" placeholder="Omvang per keer" aria-label="Omvang per keer" inputMode="decimal" required />
                <NativeSelect name="eenheid" aria-label="Eenheid werkzaamheid" defaultValue="m2">
                  {(eenheden.data ?? []).map((e) => (
                    <option key={e.code} value={e.code}>
                      {e.symbool}
                    </option>
                  ))}
                </NativeSelect>
                <Input name="frequentie_per_jaar" placeholder="Keer per jaar" aria-label="Frequentie per jaar" inputMode="decimal" required />
                <Input name="prijs_per_keer" placeholder="€ per keer" aria-label="Prijs per keer" inputMode="decimal" />
              </div>
              <fieldset className="flex flex-wrap gap-2">
                <legend className="mb-1 text-sm">Maanden</legend>
                {MAAND_KORT.map((m, i) => (
                  <label key={m} className="flex min-h-11 items-center gap-1 rounded border px-2 text-sm">
                    <input type="checkbox" name="maanden" value={i + 1} defaultChecked className="size-4" /> {m}
                  </label>
                ))}
              </fieldset>
            </ActieFormulier>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
