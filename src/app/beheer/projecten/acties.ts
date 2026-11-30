"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { vereisRol, type ActieResultaat } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formObject, projectSchema } from "@/lib/validatie/beheer";
import { dbFout } from "@/lib/db-fout";

function splits(data: z.infer<typeof projectSchema>) {
  const { interne_notities, budget_totaal, ...project } = data;
  return { project, intern: { interne_notities: interne_notities ?? null, budget_totaal: budget_totaal ?? null } };
}

export async function maakProject(_: unknown, formData: FormData): Promise<ActieResultaat> {
  await vereisRol("beheerder");
  const invoer = projectSchema.safeParse(formObject(formData));
  if (!invoer.success) return { ok: false, fout: invoer.error.issues[0].message };
  const { project, intern } = splits(invoer.data);

  const supabase = await createClient();
  const { data, error } = await supabase.from("projecten").insert(project).select("id").single();
  if (error) return { ok: false, fout: dbFout(error) };
  const { error: internFout } = await supabase.from("project_intern").insert({ project_id: data.id, ...intern });
  if (internFout) return { ok: false, fout: dbFout(internFout) };

  revalidatePath("/beheer/projecten");
  redirect(`/beheer/projecten/${data.id}`);
}

export async function wijzigProject(id: string, _: unknown, formData: FormData): Promise<ActieResultaat> {
  await vereisRol("beheerder");
  const invoer = projectSchema.safeParse(formObject(formData));
  if (!invoer.success) return { ok: false, fout: invoer.error.issues[0].message };
  const { project, intern } = splits(invoer.data);

  const supabase = await createClient();
  const { error } = await supabase.from("projecten").update(project).eq("id", id);
  if (error) return { ok: false, fout: dbFout(error) };
  const { error: internFout } = await supabase.from("project_intern").upsert({ project_id: id, ...intern });
  if (internFout) return { ok: false, fout: dbFout(internFout) };

  revalidatePath(`/beheer/projecten/${id}`);
  revalidatePath("/beheer/projecten");
  return { ok: true, melding: "Project opgeslagen." };
}

const lidSchema = z.object({
  gebruiker_id: z.uuid({ message: "Kies een hovenier" }),
  functie: z.enum(["uitvoerder", "voorman"]).default("uitvoerder"),
});

export async function voegProjectlidToe(projectId: string, _: unknown, formData: FormData): Promise<ActieResultaat> {
  await vereisRol("beheerder");
  const invoer = lidSchema.safeParse(formObject(formData));
  if (!invoer.success) return { ok: false, fout: invoer.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.from("projectleden").insert({ project_id: projectId, ...invoer.data });
  if (error) return { ok: false, fout: error.code === "23505" ? "Deze hovenier is al toegewezen." : dbFout(error) };
  revalidatePath(`/beheer/projecten/${projectId}`);
  return { ok: true, melding: "Hovenier toegewezen." };
}

export async function verwijderProjectlid(projectId: string, gebruikerId: string): Promise<ActieResultaat> {
  await vereisRol("beheerder");
  const supabase = await createClient();
  const { error } = await supabase
    .from("projectleden")
    .delete()
    .eq("project_id", projectId)
    .eq("gebruiker_id", gebruikerId);
  if (error) return { ok: false, fout: dbFout(error) };
  revalidatePath(`/beheer/projecten/${projectId}`);
  return { ok: true, melding: "Hovenier van project gehaald." };
}
