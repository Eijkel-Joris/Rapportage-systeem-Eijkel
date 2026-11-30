import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { vereisRol } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PaginaKop } from "@/components/pagina-kop";
import { ActieFormulier, ActieKnop, Veld } from "@/components/actie-formulier";
import { ROL_LABEL } from "@/lib/rollen";
import { formatDatumTijd } from "@/lib/utils";
import { anonimiseerGebruiker, wijzigGebruiker } from "../acties";

export const metadata: Metadata = { title: "Gebruiker" };

export default async function GebruikerPagina({ params }: PageProps<"/beheer/gebruikers/[id]">) {
  const ik = await vereisRol("beheerder");
  const { id } = await params;
  const supabase = await createClient();
  const { data: g } = await supabase
    .from("gebruikers")
    .select("*, organisatie:organisaties(naam), projectleden(functie, project:projecten(id, nummer, naam))")
    .eq("id", id)
    .maybeSingle();
  if (!g) notFound();

  return (
    <>
      <PaginaKop titel={g.naam} omschrijving={`${ROL_LABEL[g.rol]} · ${g.organisatie?.naam ?? ""}`}>
        <Link href="/beheer/gebruikers" className="text-sm underline">
          Terug naar overzicht
        </Link>
      </PaginaKop>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Gegevens</CardTitle>
            <CardDescription>
              Aangemaakt {formatDatumTijd(g.aangemaakt_op)} · laatst ingelogd {formatDatumTijd(g.laatst_ingelogd_op)}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {g.geanonimiseerd_op ? (
              <p className="text-muted-foreground">Deze gebruiker is op {formatDatumTijd(g.geanonimiseerd_op)} verwijderd en geanonimiseerd.</p>
            ) : (
              <ActieFormulier actie={wijzigGebruiker.bind(null, g.id)}>
                <Veld label="Naam" htmlFor="naam">
                  <Input id="naam" name="naam" defaultValue={g.naam} required />
                </Veld>
                <Veld label="E-mailadres" htmlFor="email">
                  <Input id="email" name="email" type="email" defaultValue={g.email ?? ""} required />
                </Veld>
                <Veld label="Telefoon" htmlFor="telefoon">
                  <Input id="telefoon" name="telefoon" defaultValue={g.telefoon ?? ""} />
                </Veld>
              </ActieFormulier>
            )}
          </CardContent>
        </Card>
        <div className="grid content-start gap-6">
          {g.rol === "hovenier" && (
            <Card>
              <CardHeader>
                <CardTitle>Projecten</CardTitle>
                <CardDescription>Toewijzen gaat via het project.</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="list-inside list-disc text-sm">
                  {g.projectleden.map((pl) => (
                    <li key={pl.project!.id}>
                      <Link href={`/beheer/projecten/${pl.project!.id}`} className="underline">
                        {pl.project!.nummer} {pl.project!.naam}
                      </Link>{" "}
                      ({pl.functie})
                    </li>
                  ))}
                  {g.projectleden.length === 0 && <li className="list-none text-muted-foreground">Nog geen projecten.</li>}
                </ul>
              </CardContent>
            </Card>
          )}
          {!g.geanonimiseerd_op && g.id !== ik.id && (
            <Card className="border-destructive/40">
              <CardHeader>
                <CardTitle>Verwijderen (AVG)</CardTitle>
                <CardDescription>
                  Naam, e-mail en telefoon worden gewist en het account wordt verwijderd. Registraties en het auditlog
                  blijven bestaan onder een anonieme naam. Dit kan niet ongedaan worden gemaakt. Wil je alleen de toegang
                  intrekken? Gebruik dan &quot;Deactiveren&quot;.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ActieKnop
                  actie={anonimiseerGebruiker.bind(null, g.id)}
                  variant="destructive"
                  bevestiging={`Weet je zeker dat je ${g.naam} definitief wilt verwijderen en anonimiseren?`}
                >
                  Verwijderen en anonimiseren
                </ActieKnop>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
