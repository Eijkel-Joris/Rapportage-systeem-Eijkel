"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { vereisRol, type ActieResultaat } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dbFout } from "@/lib/db-fout";
import { parseGetal } from "@/lib/import/posten";

function ververs(projectId?: string) {
  revalidatePath("/beheer/registraties", "layout");
  if (projectId) revalidatePath(`/beheer/projecten/${projectId}`, "layout");
  revalidatePath("/beheer");
}

export async function keurGoed(ids: string[]): Promise<ActieResultaat> {
  await vereisRol("beheerder");
  const lijst = z.array(z.uuid()).min(1, "Selecteer minimaal één registratie").parse(ids);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("registraties")
    .update({ status: "goedgekeurd" })
    .in("id", lijst)
    .in("status", ["ingediend", "concept"])
    .select("id, project_id");
  if (error) return { ok: false, fout: dbFout(error) };
  ververs(data?.[0]?.project_id);
  return { ok: true, melding: `${data?.length ?? 0} registratie(s) goedgekeurd.` };
}

export async function zetRegistratieStatus(
  id: string,
  status: "ingediend" | "goedgekeurd" | "vergrendeld",
): Promise<ActieResultaat> {
  await vereisRol("beheerder");
  const supabase = await createClient();
  const { data, error } = await supabase.from("registraties").update({ status }).eq("id", id).select("project_id").single();
  if (error) return { ok: false, fout: dbFout(error) };
  ververs(data.project_id);
  const tekst = { ingediend: "teruggezet naar ingediend", goedgekeurd: "goedgekeurd", vergrendeld: "vergrendeld" }[status];
  return { ok: true, melding: `Registratie ${tekst}.` };
}

export async function vergrendelWeek(projectId: string, _: unknown, formData: FormData): Promise<ActieResultaat> {
  await vereisRol("beheerder");
  const week = z.string().regex(/^\d{4}-W\d{2}$/, "Kies een week").safeParse(formData.get("week"));
  if (!week.success) return { ok: false, fout: week.error.issues[0].message };
  // ISO-week → maandag
  const [jaar, w] = week.data.split("-W").map(Number);
  const jan4 = new Date(Date.UTC(jaar, 0, 4));
  const maandag = new Date(jan4.getTime() - ((jan4.getUTCDay() + 6) % 7) * 86400000 + (w - 1) * 7 * 86400000);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("vergrendel_week", {
    p_project: projectId,
    p_maandag: maandag.toISOString().slice(0, 10),
  });
  if (error) return { ok: false, fout: dbFout(error) };
  ververs(projectId);
  return { ok: true, melding: data ? `${data} goedgekeurde registratie(s) in week ${w} vergrendeld.` : `Geen goedgekeurde registraties in week ${w}.` };
}

const regel = z.string().transform((v) => parseGetal(v) ?? 0);

/**
 * Correctie door beheerder: alleen gewijzigde regels worden bijgewerkt, zodat het auditlog per regel oud → nieuw toont.
 * Velden: uren:<gebruiker_id>, hoev:<post_id>, uitv:<werkzaamheid_id>, notitie.
 */
export async function corrigeerRegistratie(id: string, _: unknown, formData: FormData): Promise<ActieResultaat> {
  await vereisRol("beheerder");
  const supabase = await createClient();
  const { data: r, error } = await supabase
    .from("registraties")
    .select("id, project_id, status, notitie, registratie_uren(gebruiker_id, uren), registratie_hoeveelheden(id, post_id, hoeveelheid), uitvoeringen(id, werkzaamheid_id, aantal_keer)")
    .eq("id", id)
    .single();
  if (error) return { ok: false, fout: dbFout(error) };
  if (r.status === "vergrendeld") return { ok: false, fout: "Ontgrendel de registratie eerst." };

  const fouten: string[] = [];
  const pas = async (p: PromiseLike<{ error: { message: string } | null }>) => {
    const { error: e } = await p;
    if (e) fouten.push(e.message);
  };

  for (const [sleutel, ruw] of formData.entries()) {
    if (typeof ruw !== "string") continue;
    const [soort, ref] = sleutel.split(":");
    const waarde = regel.parse(ruw);
    if (soort === "uren") {
      const oud = r.registratie_uren.find((u) => u.gebruiker_id === ref);
      if (waarde > 24) return { ok: false, fout: "Meer dan 24 uur op één dag is niet mogelijk." };
      if (oud && waarde === Number(oud.uren)) continue;
      if (oud && waarde === 0) await pas(supabase.from("registratie_uren").delete().eq("registratie_id", id).eq("gebruiker_id", ref));
      else if (oud) await pas(supabase.from("registratie_uren").update({ uren: waarde }).eq("registratie_id", id).eq("gebruiker_id", ref));
      else if (waarde > 0) await pas(supabase.from("registratie_uren").insert({ registratie_id: id, gebruiker_id: ref, uren: waarde }));
    } else if (soort === "hoev") {
      const oud = r.registratie_hoeveelheden.find((h) => h.post_id === ref);
      if (oud && waarde === Number(oud.hoeveelheid)) continue;
      if (oud && waarde === 0) await pas(supabase.from("registratie_hoeveelheden").delete().eq("id", oud.id));
      else if (oud) await pas(supabase.from("registratie_hoeveelheden").update({ hoeveelheid: waarde }).eq("id", oud.id));
      else if (waarde !== 0) await pas(supabase.from("registratie_hoeveelheden").insert({ registratie_id: id, post_id: ref, hoeveelheid: waarde } as never));
    } else if (soort === "uitv") {
      const oud = r.uitvoeringen.find((u) => u.werkzaamheid_id === ref);
      if (oud && waarde === Number(oud.aantal_keer)) continue;
      if (oud && waarde === 0) await pas(supabase.from("uitvoeringen").delete().eq("id", oud.id));
      else if (oud) await pas(supabase.from("uitvoeringen").update({ aantal_keer: waarde }).eq("id", oud.id));
      else if (waarde > 0) await pas(supabase.from("uitvoeringen").insert({ registratie_id: id, werkzaamheid_id: ref, aantal_keer: waarde }));
    }
  }
  const notitie = String(formData.get("notitie") ?? "").trim() || null;
  if (notitie !== r.notitie) await pas(supabase.from("registraties").update({ notitie }).eq("id", id));

  if (fouten.length) return { ok: false, fout: `Niet alles is opgeslagen: ${fouten[0]}` };
  ververs(r.project_id);
  revalidatePath(`/beheer/registraties/${id}`);
  return { ok: true, melding: "Correctie opgeslagen (vastgelegd in het auditlog)." };
}

export async function zetFotoZichtbaar(id: string, zichtbaar: boolean): Promise<ActieResultaat> {
  await vereisRol("beheerder");
  const supabase = await createClient();
  const { data, error } = await supabase.from("fotos").update({ zichtbaar_opdrachtgever: zichtbaar }).eq("id", id).select("registratie_id").single();
  if (error) return { ok: false, fout: dbFout(error) };
  if (data.registratie_id) revalidatePath(`/beheer/registraties/${data.registratie_id}`);
  return { ok: true, melding: zichtbaar ? "Foto zichtbaar voor opdrachtgever." : "Foto verborgen voor opdrachtgever." };
}
