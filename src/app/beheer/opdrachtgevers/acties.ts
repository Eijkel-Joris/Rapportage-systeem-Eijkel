"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { vereisRol, type ActieResultaat } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { contactpersoonSchema, formObject, organisatieSchema } from "@/lib/validatie/beheer";
import { dbFout } from "@/lib/db-fout";

export async function maakOpdrachtgever(_: unknown, formData: FormData): Promise<ActieResultaat> {
  await vereisRol("beheerder");
  const invoer = organisatieSchema.safeParse(formObject(formData));
  if (!invoer.success) return { ok: false, fout: invoer.error.issues[0].message };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organisaties")
    .insert({ ...invoer.data, type: "opdrachtgever" })
    .select("id")
    .single();
  if (error) return { ok: false, fout: dbFout(error) };
  revalidatePath("/beheer/opdrachtgevers");
  redirect(`/beheer/opdrachtgevers/${data.id}`);
}

export async function wijzigOrganisatie(id: string, _: unknown, formData: FormData): Promise<ActieResultaat> {
  await vereisRol("beheerder");
  const invoer = organisatieSchema.safeParse(formObject(formData));
  if (!invoer.success) return { ok: false, fout: invoer.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.from("organisaties").update(invoer.data).eq("id", id);
  if (error) return { ok: false, fout: dbFout(error) };
  revalidatePath(`/beheer/opdrachtgevers/${id}`);
  return { ok: true, melding: "Gegevens opgeslagen." };
}

export async function voegContactpersoonToe(_: unknown, formData: FormData): Promise<ActieResultaat> {
  await vereisRol("beheerder");
  const invoer = contactpersoonSchema.safeParse(formObject(formData));
  if (!invoer.success) return { ok: false, fout: invoer.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.from("contactpersonen").insert(invoer.data);
  if (error) return { ok: false, fout: dbFout(error) };
  revalidatePath(`/beheer/opdrachtgevers/${invoer.data.organisatie_id}`);
  return { ok: true, melding: "Contactpersoon toegevoegd." };
}

export async function verwijderContactpersoon(id: string, organisatieId: string): Promise<ActieResultaat> {
  await vereisRol("beheerder");
  const supabase = await createClient();
  const { error } = await supabase.from("contactpersonen").delete().eq("id", id);
  if (error) return { ok: false, fout: dbFout(error) };
  revalidatePath(`/beheer/opdrachtgevers/${organisatieId}`);
  return { ok: true, melding: "Contactpersoon verwijderd." };
}
