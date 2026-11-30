import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PaginaKop } from "@/components/pagina-kop";
import { ActieFormulier, ActieKnop, Veld } from "@/components/actie-formulier";
import { OrganisatieVelden } from "@/components/organisatie-velden";
import { verwijderContactpersoon, voegContactpersoonToe, wijzigOrganisatie } from "../acties";

export const metadata: Metadata = { title: "Opdrachtgever" };

export default async function OpdrachtgeverPagina({ params }: PageProps<"/beheer/opdrachtgevers/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: org } = await supabase
    .from("organisaties")
    .select("*, contactpersonen(*), gebruikers(id, naam, email, actief), projecten(id, nummer, naam, status)")
    .eq("id", id)
    .eq("type", "opdrachtgever")
    .maybeSingle();
  if (!org) notFound();

  return (
    <>
      <PaginaKop titel={org.naam}>
        <Link href="/beheer/opdrachtgevers" className="text-sm underline">
          Terug naar overzicht
        </Link>
      </PaginaKop>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Gegevens</CardTitle>
          </CardHeader>
          <CardContent>
            <ActieFormulier actie={wijzigOrganisatie.bind(null, org.id)}>
              <OrganisatieVelden org={org} />
            </ActieFormulier>
          </CardContent>
        </Card>
        <div className="grid content-start gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Contactpersonen</CardTitle>
              <CardDescription>Ontvangers van rapporten worden hieruit voorgevuld.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Naam</TableHead>
                    <TableHead>E-mail</TableHead>
                    <TableHead>Rapporten</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {org.contactpersonen.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell>
                        {c.naam}
                        {c.functie && <span className="block text-xs text-muted-foreground">{c.functie}</span>}
                      </TableCell>
                      <TableCell>{c.email}</TableCell>
                      <TableCell>{c.ontvangt_rapporten ? "Ja" : "Nee"}</TableCell>
                      <TableCell className="text-right">
                        <ActieKnop
                          actie={verwijderContactpersoon.bind(null, c.id, org.id)}
                          variant="ghost"
                          bevestiging={`${c.naam} verwijderen?`}
                        >
                          Verwijderen
                        </ActieKnop>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <ActieFormulier actie={voegContactpersoonToe} knop="Contactpersoon toevoegen" resetBijSucces>
                <input type="hidden" name="organisatie_id" value={org.id} />
                <div className="grid gap-4 md:grid-cols-2">
                  <Veld label="Naam" htmlFor="cp-naam">
                    <Input id="cp-naam" name="naam" required />
                  </Veld>
                  <Veld label="Functie" htmlFor="cp-functie">
                    <Input id="cp-functie" name="functie" />
                  </Veld>
                  <Veld label="E-mail" htmlFor="cp-email">
                    <Input id="cp-email" name="email" type="email" required />
                  </Veld>
                  <Veld label="Telefoon" htmlFor="cp-tel">
                    <Input id="cp-tel" name="telefoon" />
                  </Veld>
                </div>
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input type="checkbox" name="ontvangt_rapporten" defaultChecked className="size-5" />
                  Ontvangt rapporten
                </label>
              </ActieFormulier>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Portaal-accounts</CardTitle>
              <CardDescription>
                Aanmaken via <Link href="/beheer/gebruikers" className="underline">Gebruikers</Link> met rol Opdrachtgever.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="text-sm">
                {org.gebruikers.map((g) => (
                  <li key={g.id}>
                    <Link href={`/beheer/gebruikers/${g.id}`} className="underline">
                      {g.naam}
                    </Link>{" "}
                    {g.email} {!g.actief && "(gedeactiveerd)"}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Projecten</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="text-sm">
                {org.projecten.map((p) => (
                  <li key={p.id}>
                    <Link href={`/beheer/projecten/${p.id}`} className="underline">
                      {p.nummer} {p.naam}
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
