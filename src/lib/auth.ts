import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Rol } from "@/lib/rollen";

export interface HuidigeGebruiker {
  id: string;
  naam: string;
  email: string | null;
  rol: Rol;
  organisatie_id: string;
  actief: boolean;
}

/** Huidige gebruiker, live uit de database (niet uit de JWT). Per request gecachet. */
export const huidigeGebruiker = cache(async (): Promise<HuidigeGebruiker | null> => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const id = claims?.claims?.sub;
  if (!id) return null;
  const { data } = await supabase
    .from("gebruikers")
    .select("id, naam, email, rol, organisatie_id, actief")
    .eq("id", id)
    .maybeSingle();
  return (data as HuidigeGebruiker | null) ?? null;
});

/** Voor layouts en server actions: eist een actieve gebruiker met deze rol (beheerder: ook aal2). */
export async function vereisRol(rol: Rol): Promise<HuidigeGebruiker> {
  const gebruiker = await huidigeGebruiker();
  if (!gebruiker) redirect("/inloggen");
  if (!gebruiker.actief || gebruiker.rol !== rol) redirect("/geen-toegang");
  if (rol === "beheerder") {
    const supabase = await createClient();
    const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (data?.currentLevel !== "aal2") redirect("/mfa");
  }
  return gebruiker;
}

export type ActieResultaat<T = undefined> = { ok: true; data?: T; melding?: string } | { ok: false; fout: string };
