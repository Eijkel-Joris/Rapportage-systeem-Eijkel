"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { vereisRol, type ActieResultaat } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dbFout } from "@/lib/db-fout";
import { formObject } from "@/lib/validatie/beheer";
import { parseGetal } from "@/lib/import/posten";
import { BEELDKWALITEITEN } from "@/lib/labels";

const tekst = z.string().trim().transform((v) => v || null);
const getal = z.string().trim().transform((v) => (v === "" ? null : parseGetal(v)));
const ververs = (id: string) => revalidatePath(`/beheer/projecten/${id}`, "layout");

async function uitvoeren(projectId: string, fn: () => PromiseLike<{ error: { code?: string; message: string } | null }>, melding: string): Promise<ActieResultaat> {
  await vereisRol("beheerder");
  const { error } = await fn();
  if (error) return { ok: false, fout: error.code === "23505" ? "Deze code bestaat al in dit project." : dbFout(error as never) };
  ververs(projectId);
  return { ok: true, melding };
}

// ---------------------------------------------------------------- onderhoud
export async function bewaarContract(projectId: string, _: unknown, fd: FormData): Promise<ActieResultaat> {
  const v = z
    .object({ contractnummer: tekst, startdatum: z.iso.date("Vul een startdatum in"), einddatum: z.iso.date("Vul een einddatum in"), omschrijving: tekst })
    .refine((c) => c.einddatum >= c.startdatum, { message: "Einddatum ligt vóór startdatum" })
    .safeParse(formObject(fd));
  if (!v.success) return { ok: false, fout: v.error.issues[0].message };
  const supabase = await createClient();
  return uitvoeren(projectId, () => supabase.from("onderhoud_contracten").upsert({ project_id: projectId, ...v.data }), "Contract opgeslagen.");
}

export async function bewaarGebied(projectId: string, _: unknown, fd: FormData): Promise<ActieResultaat> {
  const v = z
    .object({ code: z.string().trim().min(1, "Vul een code in"), naam: z.string().trim().min(2, "Vul een naam in"), beeldkwaliteit: z.enum(BEELDKWALITEITEN), oppervlakte_m2: getal })
    .safeParse(formObject(fd));
  if (!v.success) return { ok: false, fout: v.error.issues[0].message };
  const supabase = await createClient();
  return uitvoeren(projectId, () => supabase.from("onderhoud_gebieden").insert({ project_id: projectId, ...v.data }), "Gebied toegevoegd.");
}

export async function wijzigGebiedNiveau(projectId: string, gebiedId: string, niveau: (typeof BEELDKWALITEITEN)[number]): Promise<ActieResultaat> {
  const supabase = await createClient();
  return uitvoeren(projectId, () => supabase.from("onderhoud_gebieden").update({ beeldkwaliteit: niveau }).eq("id", gebiedId), "Beeldkwaliteit bijgewerkt.");
}

export async function bewaarWerkzaamheid(projectId: string, werkzaamheidId: string | null, _: unknown, fd: FormData): Promise<ActieResultaat> {
  const ruw = formObject(fd);
  const maanden = fd.getAll("maanden").map(Number).filter((m) => m >= 1 && m <= 12);
  const v = z
    .object({
      code: z.string().trim().min(1, "Vul een code in"),
      omschrijving: z.string().trim().min(2, "Vul een omschrijving in"),
      gebied_id: z.string().transform((x) => x || null),
      eenheid: z.string().min(1),
      hoeveelheid: getal.pipe(z.number({ message: "Vul de hoeveelheid in" }).nonnegative()),
      frequentie_per_jaar: getal.pipe(z.number({ message: "Vul de frequentie in" }).positive("Frequentie moet groter dan 0 zijn")),
      prijs_per_keer: getal,
    })
    .safeParse(ruw);
  if (!v.success) return { ok: false, fout: v.error.issues[0].message };
  if (maanden.length === 0) return { ok: false, fout: "Kies minimaal één maand" };
  const { prijs_per_keer, ...w } = v.data;
  await vereisRol("beheerder");
  const supabase = await createClient();
  const res = werkzaamheidId
    ? await supabase.from("onderhoud_werkzaamheden").update({ ...w, maanden }).eq("id", werkzaamheidId).select("id").single()
    : await supabase.from("onderhoud_werkzaamheden").insert({ ...w, maanden, project_id: projectId }).select("id").single();
  if (res.error) return { ok: false, fout: res.error.code === "23505" ? "Deze code bestaat al in dit project." : dbFout(res.error) };
  if (prijs_per_keer !== null) await supabase.from("onderhoud_werkzaamheid_prijzen").upsert({ werkzaamheid_id: res.data.id, prijs_per_keer });
  ververs(projectId);
  return { ok: true, melding: werkzaamheidId ? "Werkzaamheid opgeslagen." : "Werkzaamheid toegevoegd." };
}

export async function verwijderWerkzaamheid(projectId: string, id: string): Promise<ActieResultaat> {
  await vereisRol("beheerder");
  const supabase = await createClient();
  const { error } = await supabase.from("onderhoud_werkzaamheden").delete().eq("id", id);
  if (error?.code === "23503") {
    await supabase.from("onderhoud_werkzaamheden").update({ actief: false }).eq("id", id);
    ververs(projectId);
    return { ok: true, melding: "Er zijn al uitvoeringen geregistreerd; de werkzaamheid is gedeactiveerd." };
  }
  if (error) return { ok: false, fout: dbFout(error) };
  ververs(projectId);
  return { ok: true, melding: "Werkzaamheid verwijderd." };
}

// ---------------------------------------------------------------- meer-/minderwerk
export async function bewaarMeerminderwerk(projectId: string, _: unknown, fd: FormData): Promise<ActieResultaat> {
  const v = z
    .object({
      soort: z.enum(["meerwerk", "minderwerk"]),
      omschrijving: z.string().trim().min(3, "Vul een omschrijving in"),
      hoeveelheid: getal,
      eenheid: z.string().transform((x) => x || null),
      bedrag: getal,
      toelichting: tekst,
    })
    .safeParse(formObject(fd));
  if (!v.success) return { ok: false, fout: v.error.issues[0].message };
  const supabase = await createClient();
  return uitvoeren(projectId, () => supabase.from("meerminderwerk").insert({ ...v.data, project_id: projectId } as never), "Meer-/minderwerk toegevoegd.");
}

export async function zetMmwStatus(projectId: string, id: string, status: "aangevraagd" | "akkoord" | "afgewezen"): Promise<ActieResultaat> {
  const supabase = await createClient();
  const besloten_op = status === "aangevraagd" ? null : new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" }).format(new Date());
  return uitvoeren(projectId, () => supabase.from("meerminderwerk").update({ status, besloten_op }).eq("id", id), "Status bijgewerkt.");
}

// ---------------------------------------------------------------- oplevering
export async function bewaarOpleverpunt(projectId: string, _: unknown, fd: FormData): Promise<ActieResultaat> {
  const v = z.object({ omschrijving: z.string().trim().min(3, "Vul een omschrijving in"), locatie_omschrijving: tekst }).safeParse(formObject(fd));
  if (!v.success) return { ok: false, fout: v.error.issues[0].message };
  const supabase = await createClient();
  return uitvoeren(projectId, () => supabase.from("opleverpunten").insert({ ...v.data, project_id: projectId } as never), "Opleverpunt toegevoegd.");
}

export async function zetOpleverpuntStatusBeheer(projectId: string, id: string, status: "open" | "in_behandeling" | "gereed"): Promise<ActieResultaat> {
  const supabase = await createClient();
  return uitvoeren(projectId, () => supabase.from("opleverpunten").update({ status }).eq("id", id), "Status bijgewerkt.");
}

// ---------------------------------------------------------------- inspecties
export async function bewaarInspectie(projectId: string, _: unknown, fd: FormData): Promise<ActieResultaat> {
  const ik = await vereisRol("beheerder");
  const datum = z.iso.date("Vul een datum in").safeParse(fd.get("datum"));
  if (!datum.success) return { ok: false, fout: datum.error.issues[0].message };
  const supabase = await createClient();
  const { data: insp, error } = await supabase
    .from("inspecties")
    .insert({ project_id: projectId, datum: datum.data, inspecteur_id: ik.id, omschrijving: String(fd.get("omschrijving") ?? "").trim() || null })
    .select("id")
    .single();
  if (error) return { ok: false, fout: dbFout(error) };
  const scores = [...fd.keys()]
    .filter((k) => k.startsWith("gemeten:"))
    .map((k) => {
      const gebied = k.slice(8);
      return {
        inspectie_id: insp.id,
        gebied_id: gebied,
        gemeten: String(fd.get(k)) as (typeof BEELDKWALITEITEN)[number],
        afwijking: String(fd.get(`afwijking:${gebied}`) ?? "").trim() || null,
        herstelactie: String(fd.get(`herstel:${gebied}`) ?? "").trim() || null,
      };
    })
    .filter((s) => (BEELDKWALITEITEN as readonly string[]).includes(s.gemeten));
  if (scores.length) {
    const { error: e } = await supabase.from("inspectie_scores").insert(scores);
    if (e) return { ok: false, fout: dbFout(e) };
  }
  ververs(projectId);
  return { ok: true, melding: `Inspectie vastgelegd (${scores.length} gebieden).` };
}

export async function meldHersteld(projectId: string, scoreId: string): Promise<ActieResultaat> {
  const supabase = await createClient();
  const vandaag = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" }).format(new Date());
  return uitvoeren(projectId, () => supabase.from("inspectie_scores").update({ hersteld_op: vandaag }).eq("id", scoreId), "Herstel gemeld.");
}
