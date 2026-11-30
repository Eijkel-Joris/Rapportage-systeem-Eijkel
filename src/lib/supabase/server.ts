import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/lib/database.types";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { env } from "@/lib/env";

/** Supabase-client voor Server Components, server actions en route handlers (RLS als ingelogde gebruiker). */
export async function createClient() {
  const cookieStore = await cookies();
  // Request-time: supabase-js gebruikt Date.now() voor tokenverloop (Cache Components).
  await connection();
  return createServerClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Aangeroepen vanuit een Server Component: proxy.ts ververst de sessie al.
        }
      },
    },
  });
}
