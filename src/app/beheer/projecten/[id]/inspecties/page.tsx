import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { ActieFormulier, ActieKnop, Veld } from "@/components/actie-formulier";
import { BEELDKWALITEITEN, kwaliteitScore } from "@/lib/labels";
import { formatDatum } from "@/lib/utils";
import { bewaarInspectie, meldHersteld } from "../domein-acties";

export default async function InspectiesPagina({ params }: PageProps<"/beheer/projecten/[id]/inspecties">) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: gebieden }, { data: inspecties }] = await Promise.all([
    supabase.from("onderhoud_gebieden").select("id, code, naam, beeldkwaliteit").eq("project_id", id).order("volgorde").order("code"),
    supabase
      .from("inspecties")
      .select("id, datum, omschrijving, inspecteur:gebruikers(naam), inspectie_scores(id, gebied_id, gemeten, afwijking, herstelactie, hersteld_op)")
      .eq("project_id", id)
      .order("datum", { ascending: false }),
  ]);
  const gebied = new Map((gebieden ?? []).map((g) => [g.id, g]));
  const vandaag = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" }).format(new Date());

  return (
    <div className="grid gap-6">
      {(inspecties ?? []).map((i) => (
        <Card key={i.id}>
          <CardHeader>
            <CardTitle>Schouw {formatDatum(i.datum)}</CardTitle>
            <CardDescription>
              {i.inspecteur?.naam}
              {i.omschrijving && ` · ${i.omschrijving}`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="p-2">Gebied</th>
                  <th className="p-2">Afgesproken</th>
                  <th className="p-2">Gemeten</th>
                  <th className="p-2">Afwijking / herstelactie</th>
                  <th className="p-2" />
                </tr>
              </thead>
              <tbody>
                {i.inspectie_scores.map((s) => {
                  const g = gebied.get(s.gebied_id);
                  const onder = g && kwaliteitScore(s.gemeten) < kwaliteitScore(g.beeldkwaliteit);
                  return (
                    <tr key={s.id} className="border-b">
                      <td className="p-2">{g?.naam}</td>
                      <td className="p-2">{g?.beeldkwaliteit}</td>
                      <td className="p-2">
                        <span className={onder ? "rounded bg-red-100 px-1.5 font-semibold text-red-900" : "rounded bg-green-100 px-1.5 text-green-900"}>{s.gemeten}</span>
                      </td>
                      <td className="p-2">
                        {s.afwijking}
                        {s.herstelactie && <span className="block text-muted-foreground">→ {s.herstelactie}</span>}
                      </td>
                      <td className="p-2 text-right">
                        {onder && !s.hersteld_op && <ActieKnop actie={meldHersteld.bind(null, id, s.id)}>Hersteld</ActieKnop>}
                        {s.hersteld_op && <span className="text-xs text-muted-foreground">Hersteld {formatDatum(s.hersteld_op)}</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader>
          <CardTitle>Nieuwe schouw</CardTitle>
          <CardDescription>Gemeten beeldkwaliteit per gebied, vergeleken met het afgesproken niveau.</CardDescription>
        </CardHeader>
        <CardContent>
          {(gebieden ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">Voeg eerst gebieden toe onder &quot;Gebieden &amp; werkzaamheden&quot;.</p>
          ) : (
            <ActieFormulier actie={bewaarInspectie.bind(null, id)} knop="Schouw vastleggen">
              <div className="grid gap-4 md:grid-cols-[12rem_1fr]">
                <Veld label="Datum" htmlFor="i-datum">
                  <Input id="i-datum" name="datum" type="date" defaultValue={vandaag} required />
                </Veld>
                <Veld label="Omschrijving" htmlFor="i-oms">
                  <Input id="i-oms" name="omschrijving" placeholder="bijv. Kwartaalschouw met opdrachtgever" />
                </Veld>
              </div>
              <table className="w-full text-sm">
                <tbody>
                  {(gebieden ?? []).map((g) => (
                    <tr key={g.id} className="border-b">
                      <td className="p-2">
                        {g.naam} <span className="text-muted-foreground">(afgesproken {g.beeldkwaliteit})</span>
                      </td>
                      <td className="w-24 p-2">
                        <NativeSelect name={`gemeten:${g.id}`} defaultValue={g.beeldkwaliteit} aria-label={`Gemeten ${g.naam}`}>
                          {BEELDKWALITEITEN.map((k) => (
                            <option key={k}>{k}</option>
                          ))}
                        </NativeSelect>
                      </td>
                      <td className="p-2">
                        <Input name={`afwijking:${g.id}`} placeholder="Afwijking" aria-label={`Afwijking ${g.naam}`} />
                      </td>
                      <td className="p-2">
                        <Input name={`herstel:${g.id}`} placeholder="Herstelactie" aria-label={`Herstelactie ${g.naam}`} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ActieFormulier>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
