import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function projectKeuzelijsten() {
  const supabase = await createClient();
  const [og, pl] = await Promise.all([
    supabase.from("organisaties").select("id, naam").eq("type", "opdrachtgever").eq("actief", true).order("naam"),
    supabase.from("gebruikers").select("id, naam").eq("rol", "beheerder").eq("actief", true).order("naam"),
  ]);
  return { opdrachtgevers: og.data ?? [], projectleiders: pl.data ?? [] };
}
