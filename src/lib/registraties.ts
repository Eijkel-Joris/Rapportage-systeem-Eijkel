import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import type { RegistratieRij } from "@/components/beheer/registratie-tabel";

type Status = Database["public"]["Enums"]["registratie_status"];

export async function haalRegistraties(
  supabase: SupabaseClient<Database>,
  { projectId, status, limiet = 200 }: { projectId?: string; status?: Status[]; limiet?: number },
): Promise<RegistratieRij[]> {
  let q = supabase
    .from("registraties")
    .select(
      "id, datum, status, notitie, project:projecten(id, nummer, naam), gebruiker:gebruikers!registraties_gebruiker_id_fkey(naam), registratie_uren(uren), registratie_hoeveelheden(count), uitvoeringen(count), fotos(count)",
    )
    .order("datum", { ascending: false })
    .order("aangemaakt_op", { ascending: false })
    .limit(limiet);
  if (projectId) q = q.eq("project_id", projectId);
  if (status?.length) q = q.in("status", status);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    datum: r.datum,
    status: r.status,
    notitie: r.notitie,
    project: r.project,
    gebruiker: r.gebruiker,
    uren: r.registratie_uren.reduce((s, u) => s + Number(u.uren), 0),
    regels: (r.registratie_hoeveelheden[0]?.count ?? 0) + (r.uitvoeringen[0]?.count ?? 0),
    fotos: r.fotos[0]?.count ?? 0,
  }));
}
