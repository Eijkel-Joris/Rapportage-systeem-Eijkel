import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PaginaKop } from "@/components/pagina-kop";
import { ActieFormulier } from "@/components/actie-formulier";
import { OrganisatieVelden } from "@/components/organisatie-velden";
import { maakOpdrachtgever } from "./acties";

export const metadata: Metadata = { title: "Opdrachtgevers" };

export default async function OpdrachtgeversPagina() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("organisaties")
    .select("id, naam, plaats, contactpersonen(count), gebruikers(count), projecten(count)")
    .eq("type", "opdrachtgever")
    .order("naam");

  return (
    <>
      <PaginaKop titel="Opdrachtgevers" />
      <Card className="mb-6">
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Naam</TableHead>
                <TableHead>Plaats</TableHead>
                <TableHead className="text-right">Projecten</TableHead>
                <TableHead className="text-right">Contactpersonen</TableHead>
                <TableHead className="text-right">Portaal-accounts</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data ?? []).map((o) => (
                <TableRow key={o.id}>
                  <TableCell>
                    <Link href={`/beheer/opdrachtgevers/${o.id}`} className="font-medium hover:underline">
                      {o.naam}
                    </Link>
                  </TableCell>
                  <TableCell>{o.plaats}</TableCell>
                  <TableCell className="text-right">{o.projecten[0]?.count ?? 0}</TableCell>
                  <TableCell className="text-right">{o.contactpersonen[0]?.count ?? 0}</TableCell>
                  <TableCell className="text-right">{o.gebruikers[0]?.count ?? 0}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Nieuwe opdrachtgever</CardTitle>
        </CardHeader>
        <CardContent>
          <ActieFormulier actie={maakOpdrachtgever} knop="Opdrachtgever toevoegen">
            <OrganisatieVelden />
          </ActieFormulier>
        </CardContent>
      </Card>
    </>
  );
}
