import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PaginaKop } from "@/components/pagina-kop";
import { PROJECT_STATUS_LABEL } from "@/lib/validatie/beheer";
import { formatDatum } from "@/lib/utils";

export const metadata: Metadata = { title: "Projecten" };

export default async function ProjectenPagina() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("projecten")
    .select("id, nummer, naam, type, status, plaats, startdatum, einddatum, opdrachtgever:organisaties(naam), projectleden(count)")
    .order("nummer", { ascending: false });

  return (
    <>
      <PaginaKop titel="Projecten">
        <Button asChild>
          <Link href="/beheer/projecten/nieuw">Nieuw project</Link>
        </Button>
      </PaginaKop>
      <Card>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nummer</TableHead>
                <TableHead>Naam</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Opdrachtgever</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Periode</TableHead>
                <TableHead className="text-right">Hoveniers</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data ?? []).map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-mono">{p.nummer}</TableCell>
                  <TableCell>
                    <Link href={`/beheer/projecten/${p.id}`} className="font-medium hover:underline">
                      {p.naam}
                    </Link>
                    {p.plaats && <span className="block text-xs text-muted-foreground">{p.plaats}</span>}
                  </TableCell>
                  <TableCell>
                    <Badge variant={p.type === "aanleg" ? "default" : "secondary"}>
                      {p.type === "aanleg" ? "Aanleg" : "Onderhoud"}
                    </Badge>
                  </TableCell>
                  <TableCell>{p.opdrachtgever?.naam ?? "–"}</TableCell>
                  <TableCell>{PROJECT_STATUS_LABEL[p.status]}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatDatum(p.startdatum)} – {formatDatum(p.einddatum)}
                  </TableCell>
                  <TableCell className="text-right">{p.projectleden[0]?.count ?? 0}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
