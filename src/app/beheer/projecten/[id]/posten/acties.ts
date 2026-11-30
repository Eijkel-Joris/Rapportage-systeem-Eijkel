"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { vereisRol, type ActieResultaat } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dbFout } from "@/lib/db-fout";
import { formObject } from "@/lib/validatie/beheer";
import { parseGetal } from "@/lib/import/posten";

const getal = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (v === "") return null;
    const n = parseGetal(v);
    if (n === null || n < 0) {
      ctx.addIssue({ code: "custom", message: "Ongeldig getal" });
      return z.NEVER;
    }
    return n;
  });

const postSchema = z.object({
  code: z.string().trim().min(1, "Vul een code in").max(40),
  omschrijving: z.string().trim().min(2, "Vul een omschrijving in"),
  eenheid: z.string().min(1, "Kies een eenheid"),
  begrote_hoeveelheid: getal.pipe(z.number({ message: "Vul de begrote hoeveelheid in" })),
  eenheidsprijs: getal.optional(),
  fase: z.string().trim().transform((v) => v || null).optional(),
  deelgebied: z.string().trim().transform((v) => v || null).optional(),
});

function pad(projectId: string) {
  revalidatePath(`/beheer/projecten/${projectId}/posten`);
}

export async function bewaarPost(projectId: string, postId: string | null, _: unknown, formData: FormData): Promise<ActieResultaat> {
  await vereisRol("beheerder");
  const invoer = postSchema.safeParse(formObject(formData));
  if (!invoer.success) return { ok: false, fout: invoer.error.issues[0].message };
  const { eenheidsprijs, ...post } = invoer.data;
  const supabase = await createClient();
  const res = postId
    ? await supabase.from("aanleg_posten").update(post).eq("id", postId).select("id").single()
    : await supabase.from("aanleg_posten").insert({ ...post, project_id: projectId, volgorde: 9999 }).select("id").single();
  if (res.error) return { ok: false, fout: res.error.code === "23505" ? "Deze code bestaat al in dit project." : dbFout(res.error) };
  if (eenheidsprijs === null || eenheidsprijs === undefined) {
    await supabase.from("aanleg_post_prijzen").delete().eq("post_id", res.data.id);
  } else {
    const { error } = await supabase.from("aanleg_post_prijzen").upsert({ post_id: res.data.id, eenheidsprijs });
    if (error) return { ok: false, fout: dbFout(error) };
  }
  pad(projectId);
  return { ok: true, melding: postId ? "Post opgeslagen." : "Post toegevoegd." };
}

export async function verwijderPost(projectId: string, postId: string): Promise<ActieResultaat> {
  await vereisRol("beheerder");
  const supabase = await createClient();
  const { error } = await supabase.from("aanleg_posten").delete().eq("id", postId);
  if (error) {
    if (error.code === "23503") {
      await supabase.from("aanleg_posten").update({ actief: false }).eq("id", postId);
      pad(projectId);
      return { ok: true, melding: "Er zijn al hoeveelheden op geboekt; de post is gedeactiveerd in plaats van verwijderd." };
    }
    return { ok: false, fout: dbFout(error) };
  }
  pad(projectId);
  return { ok: true, melding: "Post verwijderd." };
}

const importSchema = z.array(
  z.object({
    code: z.string().min(1).max(40),
    omschrijving: z.string().min(1),
    eenheid: z.string().min(1),
    begrote_hoeveelheid: z.number().nonnegative(),
    eenheidsprijs: z.number().nonnegative().nullable(),
    fase: z.string().nullable(),
    deelgebied: z.string().nullable(),
  }),
).min(1, "Geen posten om te importeren").max(2000, "Maximaal 2000 posten per import");

/** Importeer posten; bestaande codes worden bijgewerkt (upsert op project + code). */
export async function importeerPosten(projectId: string, posten: unknown): Promise<ActieResultaat<{ aantal: number }>> {
  await vereisRol("beheerder");
  const invoer = importSchema.safeParse(posten);
  if (!invoer.success) return { ok: false, fout: invoer.error.issues[0].message };
  const supabase = await createClient();
  const { data: hoogste } = await supabase
    .from("aanleg_posten")
    .select("volgorde")
    .eq("project_id", projectId)
    .order("volgorde", { ascending: false })
    .limit(1)
    .maybeSingle();
  const start = (hoogste?.volgorde ?? 0) + 10;
  const { data, error } = await supabase
    .from("aanleg_posten")
    .upsert(
      invoer.data.map((p, i) => ({
        code: p.code,
        omschrijving: p.omschrijving,
        eenheid: p.eenheid,
        begrote_hoeveelheid: p.begrote_hoeveelheid,
        fase: p.fase,
        deelgebied: p.deelgebied,
        project_id: projectId,
        volgorde: start + i * 10,
        actief: true,
      })),
      { onConflict: "project_id,code" },
    )
    .select("id, code");
  if (error) return { ok: false, fout: dbFout(error, "Importeren is mislukt.") };
  const prijzen = invoer.data
    .filter((p) => p.eenheidsprijs !== null)
    .map((p) => ({ post_id: data.find((d) => d.code === p.code)!.id, eenheidsprijs: p.eenheidsprijs! }));
  if (prijzen.length) {
    const { error: pf } = await supabase.from("aanleg_post_prijzen").upsert(prijzen);
    if (pf) return { ok: false, fout: dbFout(pf, "Posten geïmporteerd, maar prijzen opslaan is mislukt.") };
  }
  pad(projectId);
  return { ok: true, data: { aantal: data.length }, melding: `${data.length} posten geïmporteerd.` };
}
