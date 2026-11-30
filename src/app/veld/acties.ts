"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { vereisRol, type ActieResultaat } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dbFout } from "@/lib/db-fout";

export async function zetOpleverpuntStatus(id: string, status: "open" | "in_behandeling" | "gereed"): Promise<ActieResultaat> {
  await vereisRol("hovenier");
  const s = z.enum(["open", "in_behandeling", "gereed"]).parse(status);
  const supabase = await createClient();
  const { data, error } = await supabase.from("opleverpunten").update({ status: s }).eq("id", id).select("project_id").single();
  if (error) return { ok: false, fout: dbFout(error) };
  revalidatePath(`/veld/project/${data.project_id}`);
  return { ok: true, melding: s === "gereed" ? "Gereed gemeld." : "Status bijgewerkt." };
}

export async function verwijderRegistratie(id: string): Promise<ActieResultaat> {
  await vereisRol("hovenier");
  const supabase = await createClient();
  const { data, error } = await supabase.from("registraties").delete().eq("id", id).select("project_id");
  if (error) return { ok: false, fout: dbFout(error) };
  if (!data?.length) return { ok: false, fout: "Deze registratie kan niet meer worden verwijderd." };
  revalidatePath(`/veld/project/${data[0].project_id}`);
  return { ok: true, melding: "Registratie verwijderd." };
}
