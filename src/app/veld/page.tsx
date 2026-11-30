import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { PakketLader } from "@/components/veld/pakket-lader";
import { SwRegistratie } from "@/components/veld/sw-registratie";

export const metadata: Metadata = { title: "Mijn projecten" };

export default async function VeldStart() {
  const supabase = await createClient();
  // RLS levert alleen projecten waaraan deze hovenier is toegewezen.
  const { data: projecten, error } = await supabase
    .from("projecten")
    .select("id, nummer, naam, type, plaats, adres, status, registraties(count)")
    .neq("status", "afgesloten")
    .order("nummer");
  if (error) throw error;
  const ids = (projecten ?? []).map((p) => p.id);

  return (
    <>
      <PakketLader projectIds={ids} />
      <SwRegistratie warm={ids.flatMap((id) => [`/veld/project/${id}`, `/veld/project/${id}/registratie`])} />
      <h1 className="mb-4 text-2xl font-semibold">Mijn projecten</h1>
      <ul className="grid gap-3" data-testid="mijn-projecten">
        {(projecten ?? []).map((p) => (
          <li key={p.id}>
            <Link
              href={`/veld/project/${p.id}`}
              className="flex min-h-16 items-center justify-between gap-3 rounded-xl border-2 bg-card p-4 active:bg-accent"
            >
              <div>
                <p className="font-mono text-sm text-muted-foreground">{p.nummer}</p>
                <p className="text-lg font-semibold">{p.naam}</p>
                {(p.adres || p.plaats) && (
                  <p className="flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="size-4" aria-hidden /> {[p.adres, p.plaats].filter(Boolean).join(", ")}
                  </p>
                )}
                <Badge variant={p.type === "aanleg" ? "default" : "secondary"} className="mt-1">
                  {p.type === "aanleg" ? "Aanleg" : "Onderhoud"}
                </Badge>
              </div>
              <ChevronRight className="size-6 shrink-0" aria-hidden />
            </Link>
          </li>
        ))}
        {(projecten ?? []).length === 0 && (
          <li className="rounded-xl border-2 border-dashed p-6 text-center text-muted-foreground">
            Je bent nog niet aan een project toegewezen. Neem contact op met kantoor.
          </li>
        )}
      </ul>
    </>
  );
}
