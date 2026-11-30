import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { PaginaKop } from "@/components/pagina-kop";
import { formatDatumTijd } from "@/lib/utils";
import type { Json } from "@/lib/database.types";

export const metadata: Metadata = { title: "Auditlog" };

const PER_PAGINA = 50;
const ACTIE_LABEL = { INSERT: "Toegevoegd", UPDATE: "Gewijzigd", DELETE: "Verwijderd" } as const;

function waarde(v: Json | undefined): string {
  if (v === null || v === undefined) return "–";
  if (typeof v === "string") return v.length > 60 ? v.slice(0, 57) + "…" : v;
  return JSON.stringify(v);
}

export default async function AuditPagina({ searchParams }: PageProps<"/beheer/audit">) {
  const { tabel, pagina } = await searchParams;
  const p = Math.max(0, Number(pagina ?? 0) || 0);
  const supabase = await createClient();
  let query = supabase
    .from("audit_log")
    .select("id, tijdstip, tabel, rij_id, actie, oud, nieuw, gewijzigde_velden, gebruiker:gebruikers(naam)")
    .order("tijdstip", { ascending: false })
    .range(p * PER_PAGINA, p * PER_PAGINA + PER_PAGINA - 1);
  if (typeof tabel === "string" && tabel) query = query.eq("tabel", tabel);
  const { data } = await query;

  const tabellen = ["projecten", "project_intern", "projectleden", "aanleg_posten", "aanleg_post_prijzen", "gebruikers", "organisaties", "contactpersonen", "app_instellingen"];

  return (
    <>
      <PaginaKop titel="Auditlog" omschrijving="Alle wijzigingen: wie, wat, wanneer, oude en nieuwe waarde." />
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        <Link href="/beheer/audit" className={!tabel ? "font-semibold underline" : "underline"}>
          Alles
        </Link>
        {tabellen.map((t) => (
          <Link key={t} href={`?tabel=${t}`} className={tabel === t ? "font-semibold underline" : "underline"}>
            {t}
          </Link>
        ))}
      </div>
      <Card>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tijdstip</TableHead>
                <TableHead>Wie</TableHead>
                <TableHead>Actie</TableHead>
                <TableHead>Tabel</TableHead>
                <TableHead>Wijziging</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data ?? []).map((a) => {
                const oud = (a.oud ?? {}) as Record<string, Json>;
                const nieuw = (a.nieuw ?? {}) as Record<string, Json>;
                return (
                  <TableRow key={a.id} className="align-top">
                    <TableCell className="whitespace-nowrap">{formatDatumTijd(a.tijdstip)}</TableCell>
                    <TableCell>{a.gebruiker?.naam ?? "Systeem"}</TableCell>
                    <TableCell>
                      <Badge variant={a.actie === "DELETE" ? "destructive" : a.actie === "UPDATE" ? "secondary" : "default"}>
                        {ACTIE_LABEL[a.actie as keyof typeof ACTIE_LABEL]}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{a.tabel}</TableCell>
                    <TableCell className="text-xs">
                      {a.actie === "UPDATE" ? (
                        <ul>
                          {(a.gewijzigde_velden ?? []).map((v) => (
                            <li key={v}>
                              <span className="font-medium">{v}</span>: <s className="text-muted-foreground">{waarde(oud[v])}</s> →{" "}
                              {waarde(nieuw[v])}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-muted-foreground">
                          {waarde((nieuw.naam ?? oud.naam ?? nieuw.omschrijving ?? oud.omschrijving ?? a.rij_id) as Json)}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <div className="mt-4 flex justify-between text-sm">
            {p > 0 ? <Link className="underline" href={`?${new URLSearchParams({ ...(tabel ? { tabel: String(tabel) } : {}), pagina: String(p - 1) })}`}>← Nieuwer</Link> : <span />}
            {(data?.length ?? 0) === PER_PAGINA && (
              <Link className="underline" href={`?${new URLSearchParams({ ...(tabel ? { tabel: String(tabel) } : {}), pagina: String(p + 1) })}`}>Ouder →</Link>
            )}
          </div>
        </CardContent>
      </Card>
    </>
  );
}
