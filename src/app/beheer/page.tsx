import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PaginaKop } from "@/components/pagina-kop";
import { formatDatumTijd } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

export default async function BeheerDashboard() {
  const supabase = await createClient();
  const [projecten, gebruikers, audit, teBeoordelen] = await Promise.all([
    supabase.from("projecten").select("type, status"),
    supabase.from("gebruikers").select("rol, actief"),
    supabase
      .from("audit_log")
      .select("id, tijdstip, tabel, actie, gebruiker:gebruikers(naam)")
      .order("tijdstip", { ascending: false })
      .limit(8),
    supabase.from("registraties").select("id", { count: "exact", head: true }).eq("status", "ingediend"),
  ]);

  const actief = (projecten.data ?? []).filter((p) => p.status !== "afgesloten");
  const licenties = (gebruikers.data ?? []).filter((g) => g.actief);

  const tegels = [
    { titel: "Wacht op goedkeuring", waarde: teBeoordelen.count ?? 0, href: "/beheer/registraties" },
    { titel: "Actieve projecten", waarde: actief.length, href: "/beheer/projecten" },
    { titel: "Aanleg", waarde: actief.filter((p) => p.type === "aanleg").length, href: "/beheer/projecten" },
    { titel: "Actieve licenties", waarde: licenties.length, href: "/beheer/gebruikers" },
  ];

  return (
    <>
      <PaginaKop titel="Dashboard" omschrijving="Overzicht van projecten en activiteit" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tegels.map((t) => (
          <Link key={t.titel} href={t.href}>
            <Card className="hover:border-primary">
              <CardHeader>
                <CardDescription>{t.titel}</CardDescription>
                <CardTitle className="text-3xl">{t.waarde}</CardTitle>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Recente wijzigingen</CardTitle>
          <CardDescription>
            Voortgangssignalen (overschrijding, achterstand) volgen in fase 6.{" "}
            <Link href="/beheer/audit" className="underline">
              Volledig auditlog
            </Link>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y text-sm">
            {(audit.data ?? []).map((a) => (
              <li key={a.id} className="flex justify-between gap-4 py-2">
                <span>
                  {a.gebruiker?.naam ?? "Systeem"} · {a.actie.toLowerCase()} · {a.tabel}
                </span>
                <span className="text-muted-foreground">{formatDatumTijd(a.tijdstip)}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </>
  );
}
