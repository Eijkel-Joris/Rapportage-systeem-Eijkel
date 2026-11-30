import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PaginaKop } from "@/components/pagina-kop";
import { PROJECT_STATUS_LABEL } from "@/lib/validatie/beheer";
import { formatDatum } from "@/lib/utils";

export const metadata: Metadata = { title: "Projectportaal" };

export default async function PortaalStart() {
  const supabase = await createClient();
  // RLS: alleen projecten van de eigen organisatie met portaal_zichtbaar.
  const { data: projecten, error } = await supabase
    .from("projecten")
    .select("id, nummer, naam, type, status, plaats, startdatum, einddatum, projectleider:gebruikers!projecten_projectleider_id_fkey(naam)")
    .order("nummer", { ascending: false });
  if (error) throw error;

  return (
    <>
      <PaginaKop titel="Uw projecten" omschrijving="Voortgang, foto's en rapporten van uw projecten." />
      <div className="grid gap-4 md:grid-cols-2" data-testid="portaal-projecten">
        {(projecten ?? []).map((p) => (
          <Card key={p.id}>
            <CardHeader>
              <CardDescription className="font-mono">{p.nummer}</CardDescription>
              <CardTitle className="text-lg">{p.naam}</CardTitle>
              <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                <Badge variant="secondary">{p.type === "aanleg" ? "Aanleg" : "Onderhoud"}</Badge>
                <span>{PROJECT_STATUS_LABEL[p.status]}</span>
                <span>
                  {formatDatum(p.startdatum)} – {formatDatum(p.einddatum)}
                </span>
              </div>
              {p.projectleider && <p className="text-sm">Projectleider: {p.projectleider.naam}</p>}
            </CardHeader>
          </Card>
        ))}
        {(projecten ?? []).length === 0 && <p className="text-muted-foreground">Er zijn nog geen projecten zichtbaar.</p>}
      </div>
    </>
  );
}
