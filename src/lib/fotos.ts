import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

export interface FotoMetUrl {
  id: string;
  bijschrift: string | null;
  genomen_op: string | null;
  zichtbaar_opdrachtgever: boolean;
  thumbUrl: string | null;
  url: string | null;
}

/** Signed URL's (1 uur) – foto's zijn nooit publiek. Storage-RLS volgt de RLS van public.fotos. */
export async function metSignedUrls<T extends { id: string; pad: string; thumb_pad: string }>(
  supabase: SupabaseClient<Database>,
  fotos: T[],
  geldigSeconden = 3600,
): Promise<(T & { thumbUrl: string | null; url: string | null })[]> {
  if (fotos.length === 0) return [];
  const paden = fotos.flatMap((f) => [f.thumb_pad, f.pad]);
  const { data } = await supabase.storage.from("fotos").createSignedUrls(paden, geldigSeconden);
  const map = new Map((data ?? []).map((d) => [d.path, d.signedUrl]));
  return fotos.map((f) => ({ ...f, thumbUrl: map.get(f.thumb_pad) ?? null, url: map.get(f.pad) ?? null }));
}
