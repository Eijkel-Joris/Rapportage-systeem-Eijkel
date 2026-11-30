import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import type { Database } from "@/lib/database.types";

/**
 * Service-role client: omzeilt RLS. Alleen gebruiken voor Auth-beheer (gebruikers aanmaken/blokkeren/verwijderen),
 * cron en deellinks – en altijd pas nadat de aanroeper als beheerder is gecontroleerd.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("SUPABASE_SECRET_KEY ontbreekt");
  return createSupabaseClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
