"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { vereisRol, type ActieResultaat } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { formObject, gebruikerSchema, gebruikerWijzigenSchema } from "@/lib/validatie/beheer";
import { dbFout } from "@/lib/db-fout";
import { INGANG, type Rol } from "@/lib/rollen";

const PERMANENT_GEBLOKKEERD = "876000h"; // ±100 jaar

async function eigenOrganisatieId() {
  const supabase = await createClient();
  const { data } = await supabase.from("organisaties").select("id").eq("type", "eigen").single();
  return data?.id ?? null;
}

async function loginUrlVoor(rol: Rol) {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  const basis = rol === "opdrachtgever" && process.env.NEXT_PUBLIC_PORTAAL_URL ? process.env.NEXT_PUBLIC_PORTAAL_URL : `${proto}://${host}`;
  return { basis, ingang: INGANG[rol] };
}

export async function maakGebruiker(_: unknown, formData: FormData): Promise<ActieResultaat> {
  await vereisRol("beheerder");
  const invoer = gebruikerSchema.safeParse(formObject(formData));
  if (!invoer.success) return { ok: false, fout: invoer.error.issues[0].message };
  const g = invoer.data;

  const supabase = await createClient();

  // Licentielimiet per rol (optioneel ingesteld).
  const { data: instellingen } = await supabase.from("app_instellingen").select("max_licenties").single();
  const max = (instellingen?.max_licenties as Record<string, number> | null)?.[g.rol];
  if (typeof max === "number") {
    const { count } = await supabase
      .from("gebruikers")
      .select("id", { count: "exact", head: true })
      .eq("rol", g.rol)
      .eq("actief", true);
    if ((count ?? 0) >= max) {
      return { ok: false, fout: `Het maximum aantal actieve licenties voor deze rol (${max}) is bereikt.` };
    }
  }

  const organisatieId = g.rol === "opdrachtgever" ? g.organisatie_id : await eigenOrganisatieId();
  if (!organisatieId) return { ok: false, fout: "Organisatie niet gevonden." };

  const admin = createAdminClient();
  const { data: auth, error: authFout } = await admin.auth.admin.createUser({ email: g.email, email_confirm: true });
  if (authFout || !auth.user) {
    return {
      ok: false,
      fout: authFout?.code === "email_exists" ? "Er bestaat al een account met dit e-mailadres." : "Account aanmaken is mislukt.",
    };
  }

  // Insert met de client van de beheerder, zodat het auditlog de beheerder als maker vastlegt.
  const { error } = await supabase.from("gebruikers").insert({
    id: auth.user.id,
    email: g.email,
    naam: g.naam,
    telefoon: g.telefoon ?? null,
    rol: g.rol,
    organisatie_id: organisatieId,
  });
  if (error) {
    await admin.auth.admin.deleteUser(auth.user.id);
    return { ok: false, fout: dbFout(error, "Account aanmaken is mislukt.") };
  }

  let melding = `Account voor ${g.naam} is aangemaakt.`;
  if (g.stuur_uitnodiging) {
    const { basis } = await loginUrlVoor(g.rol);
    const { error: mailFout } = await admin.auth.signInWithOtp({
      email: g.email,
      options: { shouldCreateUser: false, emailRedirectTo: `${basis}/auth/bevestig` },
    });
    melding += mailFout ? " De uitnodiging kon niet worden verstuurd." : " Er is een inloglink verstuurd.";
  }

  revalidatePath("/beheer/gebruikers");
  return { ok: true, melding };
}

export async function wijzigGebruiker(id: string, _: unknown, formData: FormData): Promise<ActieResultaat> {
  await vereisRol("beheerder");
  const invoer = gebruikerWijzigenSchema.safeParse(formObject(formData));
  if (!invoer.success) return { ok: false, fout: invoer.error.issues[0].message };

  const supabase = await createClient();
  const { data: huidig } = await supabase.from("gebruikers").select("email, geanonimiseerd_op").eq("id", id).single();
  if (!huidig || huidig.geanonimiseerd_op) return { ok: false, fout: "Deze gebruiker kan niet meer worden gewijzigd." };

  if (huidig.email !== invoer.data.email) {
    const { error } = await createAdminClient().auth.admin.updateUserById(id, {
      email: invoer.data.email,
      email_confirm: true,
    });
    if (error) return { ok: false, fout: "Het e-mailadres kon niet worden gewijzigd (al in gebruik?)." };
  }

  const { error } = await supabase
    .from("gebruikers")
    .update({ naam: invoer.data.naam, email: invoer.data.email, telefoon: invoer.data.telefoon ?? null })
    .eq("id", id);
  if (error) return { ok: false, fout: dbFout(error) };

  revalidatePath("/beheer/gebruikers");
  return { ok: true, melding: "Wijzigingen opgeslagen." };
}

export async function zetGebruikerActief(id: string, actief: boolean): Promise<ActieResultaat> {
  const ik = await vereisRol("beheerder");
  if (id === ik.id && !actief) return { ok: false, fout: "Je kunt je eigen account niet deactiveren." };

  const supabase = await createClient();
  const { error } = await supabase.from("gebruikers").update({ actief }).eq("id", id);
  if (error) return { ok: false, fout: dbFout(error) };

  const { error: banFout } = await createAdminClient().auth.admin.updateUserById(id, {
    ban_duration: actief ? "none" : PERMANENT_GEBLOKKEERD,
  });
  if (banFout) return { ok: false, fout: "Status opgeslagen, maar inloggen kon niet worden geblokkeerd/vrijgegeven." };

  revalidatePath("/beheer/gebruikers");
  return { ok: true, melding: actief ? "Licentie is weer actief." : "Licentie is gedeactiveerd. Historische gegevens blijven bewaard." };
}

export async function anonimiseerGebruiker(id: string): Promise<ActieResultaat> {
  const ik = await vereisRol("beheerder");
  if (id === ik.id) return { ok: false, fout: "Je kunt jezelf niet verwijderen." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("anonimiseer_gebruiker", { p_gebruiker: id });
  if (error) return { ok: false, fout: dbFout(error, "Anonimiseren is mislukt.") };

  // Auth-account (met e-mailadres) definitief verwijderen; de gebruikersrij blijft geanonimiseerd bestaan.
  await createAdminClient().auth.admin.deleteUser(id);

  revalidatePath("/beheer/gebruikers");
  return { ok: true, melding: "Gebruiker is verwijderd en geanonimiseerd. Registraties blijven bewaard." };
}

export async function stuurInloglink(id: string): Promise<ActieResultaat> {
  await vereisRol("beheerder");
  const supabase = await createClient();
  const { data: g } = await supabase.from("gebruikers").select("email, rol, actief").eq("id", id).single();
  if (!g?.email || !g.actief) return { ok: false, fout: "Deze gebruiker is niet actief." };
  const { basis } = await loginUrlVoor(g.rol);
  const { error } = await createAdminClient().auth.signInWithOtp({
    email: g.email,
    options: { shouldCreateUser: false, emailRedirectTo: `${basis}/auth/bevestig` },
  });
  if (error) return { ok: false, fout: "Versturen is mislukt. Probeer het over een minuut opnieuw." };
  return { ok: true, melding: `Inloglink verstuurd naar ${g.email}.` };
}
