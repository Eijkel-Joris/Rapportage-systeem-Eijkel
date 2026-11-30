import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { ActieFormulier, ActieKnop } from "@/components/actie-formulier";
import { MMW_STATUS_LABEL } from "@/lib/labels";
import { formatAantal, formatBedrag } from "@/lib/berekeningen/voortgang";
import { formatDatum } from "@/lib/utils";
import { bewaarMeerminderwerk, zetMmwStatus } from "../domein-acties";

export default async function MeerminderwerkPagina({ params }: PageProps<"/beheer/projecten/[id]/meerminderwerk">) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data }, { data: eenheden }] = await Promise.all([
    supabase.from("meerminderwerk").select("*").eq("project_id", id).order("nummer"),
    supabase.from("eenheden").select("code, symbool").order("volgorde"),
  ]);
  const saldo = (data ?? [])
    .filter((m) => m.status === "akkoord")
    .reduce((s, m) => s + (m.soort === "minderwerk" ? -1 : 1) * Number(m.bedrag ?? 0), 0);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Meer- en minderwerk</CardTitle>
        <p className="text-sm text-muted-foreground">Saldo akkoord: <strong>{formatBedrag(saldo)}</strong></p>
      </CardHeader>
      <CardContent className="grid gap-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="p-2">Nr</th>
              <th className="p-2">Soort</th>
              <th className="p-2">Omschrijving</th>
              <th className="p-2 text-right">Hoeveelheid</th>
              <th className="p-2 text-right">Bedrag</th>
              <th className="p-2">Status</th>
              <th className="p-2" />
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((m) => (
              <tr key={m.id} className="border-b">
                <td className="p-2">{m.nummer}</td>
                <td className="p-2">{m.soort === "meerwerk" ? "Meerwerk" : "Minderwerk"}</td>
                <td className="p-2">
                  {m.omschrijving}
                  {m.toelichting && <span className="block text-xs text-muted-foreground">{m.toelichting}</span>}
                </td>
                <td className="p-2 text-right">{m.hoeveelheid ? `${formatAantal(Number(m.hoeveelheid))} ${m.eenheid ?? ""}` : "–"}</td>
                <td className="p-2 text-right">{formatBedrag(m.bedrag === null ? null : (m.soort === "minderwerk" ? -1 : 1) * Number(m.bedrag))}</td>
                <td className="p-2">
                  <Badge variant={m.status === "akkoord" ? "default" : m.status === "afgewezen" ? "destructive" : "waarschuwing"}>{MMW_STATUS_LABEL[m.status]}</Badge>
                  {m.besloten_op && <span className="block text-xs text-muted-foreground">{formatDatum(m.besloten_op)}</span>}
                </td>
                <td className="flex gap-1 p-2">
                  {m.status !== "akkoord" && <ActieKnop actie={zetMmwStatus.bind(null, id, m.id, "akkoord")}>Akkoord</ActieKnop>}
                  {m.status !== "afgewezen" && <ActieKnop actie={zetMmwStatus.bind(null, id, m.id, "afgewezen")} variant="ghost">Afwijzen</ActieKnop>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <ActieFormulier actie={bewaarMeerminderwerk.bind(null, id)} knop="Toevoegen" resetBijSucces>
          <div className="grid gap-2 md:grid-cols-[9rem_1fr_6rem_6rem_8rem]">
            <NativeSelect name="soort" aria-label="Soort">
              <option value="meerwerk">Meerwerk</option>
              <option value="minderwerk">Minderwerk</option>
            </NativeSelect>
            <Input name="omschrijving" placeholder="Omschrijving" aria-label="Omschrijving meerwerk" required />
            <Input name="hoeveelheid" placeholder="Hoev." aria-label="Hoeveelheid meerwerk" inputMode="decimal" />
            <NativeSelect name="eenheid" aria-label="Eenheid meerwerk" defaultValue="">
              <option value="">–</option>
              {(eenheden ?? []).map((e) => (
                <option key={e.code} value={e.code}>{e.symbool}</option>
              ))}
            </NativeSelect>
            <Input name="bedrag" placeholder="Bedrag €" aria-label="Bedrag" inputMode="decimal" />
          </div>
          <Input name="toelichting" placeholder="Toelichting (optioneel)" aria-label="Toelichting" />
        </ActieFormulier>
      </CardContent>
    </Card>
  );
}
