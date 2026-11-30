import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { vereisRol } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { PaginaKop } from "@/components/pagina-kop";
import { ActieKnop } from "@/components/actie-formulier";
import { ROLLEN, ROL_LABEL } from "@/lib/rollen";
import { formatDatumTijd } from "@/lib/utils";
import { NieuweGebruiker } from "./nieuwe-gebruiker";
import { stuurInloglink, zetGebruikerActief } from "./acties";

export const metadata: Metadata = { title: "Gebruikers & licenties" };

export default async function GebruikersPagina({ searchParams }: PageProps<"/beheer/gebruikers">) {
  const ik = await vereisRol("beheerder");
  const { rol: filterRol, toon } = await searchParams;
  const supabase = await createClient();

  const [{ data: gebruikers }, { data: organisaties }, { data: instellingen }] = await Promise.all([
    supabase
      .from("gebruikers")
      .select("id, naam, email, rol, actief, laatst_ingelogd_op, geanonimiseerd_op, organisatie:organisaties(naam)")
      .order("naam"),
    supabase.from("organisaties").select("id, naam").eq("type", "opdrachtgever").eq("actief", true).order("naam"),
    supabase.from("app_instellingen").select("max_licenties").single(),
  ]);

  const max = (instellingen?.max_licenties ?? {}) as Record<string, number>;
  const alle = gebruikers ?? [];
  const zichtbaar = alle
    .filter((g) => (toon === "alle" ? true : !g.geanonimiseerd_op))
    .filter((g) => (typeof filterRol === "string" ? g.rol === filterRol : true));

  return (
    <>
      <PaginaKop titel="Gebruikers & licenties" omschrijving="Een licentie is een actief account met een rol." />

      <div className="mb-6 grid gap-4 sm:grid-cols-3" data-testid="licenties">
        {ROLLEN.map((rol) => {
          const actief = alle.filter((g) => g.rol === rol && g.actief).length;
          const inactief = alle.filter((g) => g.rol === rol && !g.actief && !g.geanonimiseerd_op).length;
          return (
            <Card key={rol}>
              <CardHeader>
                <CardDescription>{ROL_LABEL[rol]}s</CardDescription>
                <CardTitle className="text-3xl" data-testid={`licenties-${rol}`}>
                  {actief}
                  {max[rol] ? <span className="text-base font-normal text-muted-foreground"> / {max[rol]}</span> : null}
                </CardTitle>
                <p className="text-xs text-muted-foreground">actief · {inactief} gedeactiveerd</p>
              </CardHeader>
            </Card>
          );
        })}
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Nieuwe gebruiker</CardTitle>
          <CardDescription>Er is geen zelfregistratie: accounts worden hier aangemaakt.</CardDescription>
        </CardHeader>
        <CardContent>
          <NieuweGebruiker organisaties={organisaties ?? []} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap gap-2 text-sm">
            <Link className={!filterRol ? "font-semibold underline" : "underline"} href="/beheer/gebruikers">
              Alle rollen
            </Link>
            {ROLLEN.map((r) => (
              <Link key={r} className={filterRol === r ? "font-semibold underline" : "underline"} href={`?rol=${r}`}>
                {ROL_LABEL[r]}s
              </Link>
            ))}
            <Link className="ml-auto underline" href={toon === "alle" ? "?" : "?toon=alle"}>
              {toon === "alle" ? "Verberg verwijderde" : "Toon verwijderde"}
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Naam</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Organisatie</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Laatst ingelogd</TableHead>
                <TableHead className="text-right">Acties</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {zichtbaar.map((g) => (
                <TableRow key={g.id} data-testid={`gebruiker-${g.email ?? g.id}`}>
                  <TableCell>
                    <Link href={`/beheer/gebruikers/${g.id}`} className="font-medium underline-offset-4 hover:underline">
                      {g.naam}
                    </Link>
                  </TableCell>
                  <TableCell>{g.email ?? "–"}</TableCell>
                  <TableCell>{ROL_LABEL[g.rol]}</TableCell>
                  <TableCell>{g.organisatie?.naam}</TableCell>
                  <TableCell>
                    {g.geanonimiseerd_op ? (
                      <Badge variant="outline">Verwijderd</Badge>
                    ) : g.actief ? (
                      <Badge>Actief</Badge>
                    ) : (
                      <Badge variant="waarschuwing">Gedeactiveerd</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDatumTijd(g.laatst_ingelogd_op)}</TableCell>
                  <TableCell>
                    {!g.geanonimiseerd_op && g.id !== ik.id && (
                      <div className="flex justify-end gap-2">
                        {g.actief && <ActieKnop actie={stuurInloglink.bind(null, g.id)}>Inloglink</ActieKnop>}
                        <ActieKnop
                          actie={zetGebruikerActief.bind(null, g.id, !g.actief)}
                          bevestiging={g.actief ? `Licentie van ${g.naam} deactiveren?` : undefined}
                        >
                          {g.actief ? "Deactiveren" : "Activeren"}
                        </ActieKnop>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
