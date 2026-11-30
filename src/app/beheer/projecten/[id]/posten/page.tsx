import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBedrag, formatProcent, voortgangPerFase } from "@/lib/berekeningen/voortgang";
import { ImportPosten } from "./import-posten";
import { NieuwePost, PostenTabel, type PostRegel } from "./post-rij";

export const metadata: Metadata = { title: "Posten" };

export default async function PostenPagina({ params }: PageProps<"/beheer/projecten/[id]/posten">) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: voortgang, error }, { data: prijzen }, { data: eenheden }, { data: intern }] = await Promise.all([
    supabase.from("aanleg_post_voortgang").select("*").eq("project_id", id).order("volgorde").order("code"),
    supabase.from("aanleg_post_prijzen").select("post_id, eenheidsprijs, post:aanleg_posten!inner(project_id)").eq("post.project_id", id),
    supabase.from("eenheden").select("code, symbool").eq("actief", true).order("volgorde"),
    supabase.from("project_intern").select("budget_totaal").eq("project_id", id).maybeSingle(),
  ]);
  if (error) throw error;
  const prijsMap = new Map((prijzen ?? []).map((p) => [p.post_id, Number(p.eenheidsprijs)]));
  const posten: PostRegel[] = (voortgang ?? []).map((v) => ({
    post_id: v.post_id!,
    code: v.code!,
    omschrijving: v.omschrijving!,
    eenheid: v.eenheid!,
    fase: v.fase,
    deelgebied: v.deelgebied,
    begrote_hoeveelheid: Number(v.begrote_hoeveelheid),
    goedgekeurd: Number(v.goedgekeurd),
    ingediend: Number(v.ingediend),
    eenheidsprijs: prijsMap.get(v.post_id!) ?? null,
  }));
  const fasen = voortgangPerFase(posten, prijsMap);
  const begroot = posten.reduce((s, p) => s + p.begrote_hoeveelheid * (p.eenheidsprijs ?? 0), 0);
  const uitgevoerd = posten.reduce((s, p) => s + p.goedgekeurd * (p.eenheidsprijs ?? 0), 0);
  const overschreden = posten.filter((p) => p.begrote_hoeveelheid > 0 && p.goedgekeurd + p.ingediend > p.begrote_hoeveelheid * 1.1);

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardDescription>Begrote waarde posten</CardDescription>
            <CardTitle className="text-2xl">{formatBedrag(begroot)}</CardTitle>
            {intern?.budget_totaal != null && <p className="text-xs text-muted-foreground">Budget project {formatBedrag(Number(intern.budget_totaal))}</p>}
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Uitgevoerd (goedgekeurd)</CardDescription>
            <CardTitle className="text-2xl">{formatBedrag(uitgevoerd)}</CardTitle>
            <p className="text-xs text-muted-foreground">{formatProcent(begroot ? (uitgevoerd / begroot) * 100 : null)} van begroot</p>
          </CardHeader>
        </Card>
        <Card className="sm:col-span-2">
          <CardHeader>
            <CardDescription>Voortgang per fase</CardDescription>
            <ul className="grid gap-1 text-sm">
              {fasen.map((f) => (
                <li key={f.fase} className="grid grid-cols-[8rem_1fr_3rem] items-center gap-2">
                  <span className="truncate">{f.fase}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-muted">
                    <span className="block h-full bg-primary" style={{ width: `${Math.min(100, f.percentage)}%` }} />
                  </span>
                  <span className="text-right">{formatProcent(f.percentage)}</span>
                </li>
              ))}
            </ul>
          </CardHeader>
        </Card>
      </div>

      {overschreden.length > 0 && (
        <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
          <strong>{overschreden.length} post(en) meer dan 10% boven begroting:</strong>{" "}
          {overschreden.map((p) => p.code).join(", ")}. Overweeg meerwerk aan te vragen.
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Posten</CardTitle>
          <CardDescription>Hoveniers kunnen alleen hoeveelheden op deze posten boeken; prijzen zien zij niet.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <PostenTabel projectId={id} posten={posten} eenheden={eenheden ?? []} />
          <div className="rounded-lg border border-dashed p-3">
            <p className="mb-2 text-sm font-medium">Post toevoegen</p>
            <NieuwePost projectId={id} eenheden={eenheden ?? []} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Importeren uit Excel of CSV</CardTitle>
          <CardDescription>Bijvoorbeeld een bestek of begroting. Kolommen worden automatisch herkend en zijn aan te passen.</CardDescription>
        </CardHeader>
        <CardContent>
          <ImportPosten projectId={id} />
        </CardContent>
      </Card>
    </div>
  );
}
