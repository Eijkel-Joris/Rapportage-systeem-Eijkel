import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { PaginaKop } from "@/components/pagina-kop";
import { ActieFormulier, ActieKnop, Veld } from "@/components/actie-formulier";
import { ProjectVelden } from "../project-velden";
import { projectKeuzelijsten } from "../keuzelijsten";
import { verwijderProjectlid, voegProjectlidToe, wijzigProject } from "../acties";

export const metadata: Metadata = { title: "Project" };

export default async function ProjectPagina({ params }: PageProps<"/beheer/projecten/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: project }, { data: hoveniers }, lijsten] = await Promise.all([
    supabase
      .from("projecten")
      .select("*, project_intern(*), projectleden(functie, gebruiker:gebruikers(id, naam, actief)), aanleg_posten(count)")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("gebruikers").select("id, naam").eq("rol", "hovenier").eq("actief", true).order("naam"),
    projectKeuzelijsten(),
  ]);
  if (!project) notFound();

  const intern = project.project_intern;
  const leden = project.projectleden;
  const beschikbaar = (hoveniers ?? []).filter((h) => !leden.some((l) => l.gebruiker?.id === h.id));

  return (
    <>
      <PaginaKop titel={`${project.nummer} · ${project.naam}`}>
        <Link href="/beheer/projecten" className="text-sm underline">
          Terug naar projecten
        </Link>
      </PaginaKop>
      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Projectgegevens</CardTitle>
          </CardHeader>
          <CardContent>
            <ActieFormulier actie={wijzigProject.bind(null, project.id)}>
              <ProjectVelden
                waarden={{
                  ...project,
                  interne_notities: intern?.interne_notities,
                  budget_totaal: intern?.budget_totaal,
                }}
                typeVast={(project.aanleg_posten[0]?.count ?? 0) > 0}
                {...lijsten}
              />
            </ActieFormulier>
          </CardContent>
        </Card>
        <Card className="content-start">
          <CardHeader>
            <CardTitle>Hoveniers op dit project</CardTitle>
            <CardDescription>Alleen toegewezen hoveniers zien dit project in de veld-app.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <ul className="divide-y" data-testid="projectleden">
              {leden.map((l) => (
                <li key={l.gebruiker!.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <span>
                    {l.gebruiker!.naam} <span className="text-muted-foreground">({l.functie})</span>
                    {!l.gebruiker!.actief && <span className="text-muted-foreground"> – gedeactiveerd</span>}
                  </span>
                  <ActieKnop actie={verwijderProjectlid.bind(null, project.id, l.gebruiker!.id)} variant="ghost">
                    Verwijderen
                  </ActieKnop>
                </li>
              ))}
              {leden.length === 0 && <li className="py-2 text-sm text-muted-foreground">Nog niemand toegewezen.</li>}
            </ul>
            {beschikbaar.length > 0 && (
              <ActieFormulier actie={voegProjectlidToe.bind(null, project.id)} knop="Toewijzen">
                <Veld label="Hovenier" htmlFor="lid">
                  <NativeSelect id="lid" name="gebruiker_id" required defaultValue="">
                    <option value="" disabled>
                      Kies…
                    </option>
                    {beschikbaar.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.naam}
                      </option>
                    ))}
                  </NativeSelect>
                </Veld>
                <Veld label="Functie" htmlFor="functie">
                  <NativeSelect id="functie" name="functie" defaultValue="uitvoerder">
                    <option value="uitvoerder">Uitvoerder</option>
                    <option value="voorman">Voorman</option>
                  </NativeSelect>
                </Veld>
              </ActieFormulier>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
