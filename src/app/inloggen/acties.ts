"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { codeSchema, emailSchema } from "@/lib/validatie/auth";
import { INGANG, veiligVolgende } from "@/lib/rollen";

export type InlogStatus =
  | { stap: "email"; fout?: string }
  | { stap: "code"; email: string; fout?: string; melding?: string };

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function vraagInloglinkAan(_vorige: InlogStatus, formData: FormData): Promise<InlogStatus> {
  const email = emailSchema.safeParse(formData.get("email"));
  if (!email.success) return { stap: "email", fout: email.error.issues[0].message };

  // Alleen mailen naar actieve licenties. (GoTrue zou ook naar geblokkeerde accounts een link sturen,
  // die daarna bij verificatie faalt – verwarrend voor de gebruiker.)
  const { data: account } = await createAdminClient()
    .from("gebruikers")
    .select("actief")
    .eq("email", email.data)
    .maybeSingle();
  const neutraal: InlogStatus = {
    stap: "code",
    email: email.data,
    melding: "Als dit adres bij ons bekend is, ontvang je binnen een minuut een e-mail met een inloglink en een code.",
  };
  if (!account?.actief) return neutraal;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: email.data,
    options: { shouldCreateUser: false, emailRedirectTo: `${await origin()}/auth/bevestig` },
  });

  // Bewust geen onderscheid tussen "onbekend adres" en "verstuurd": voorkomt het raden van accounts.
  if (error && error.status === 429) {
    return { stap: "email", fout: "Te veel pogingen. Wacht een minuut en probeer het opnieuw." };
  }
  return neutraal;
}

export async function controleerCode(vorige: InlogStatus, formData: FormData): Promise<InlogStatus> {
  const email = vorige.stap === "code" ? vorige.email : "";
  const code = codeSchema.safeParse(formData.get("code"));
  if (!code.success) return { stap: "code", email, fout: code.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ email, token: code.data, type: "email" });
  if (error || !data.user) return { stap: "code", email, fout: "Deze code is onjuist of verlopen. Vraag een nieuwe aan." };

  // Direct naar de eigen ingang (of het gevraagde pad); de proxy controleert dat pad daarna alsnog.
  const { data: g } = await supabase.from("gebruikers").select("rol").eq("id", data.user.id).maybeSingle();
  const standaard = g ? INGANG[g.rol] : "/geen-toegang?reden=geen-account";
  redirect(veiligVolgende(formData.get("volgende")?.toString(), standaard));
}
