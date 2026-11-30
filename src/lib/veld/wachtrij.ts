"use client";

import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import type { ProjectPakket, RegistratiePayload, WachtendeFoto, WachtendeRegistratie } from "./types";
import { rdPuntEwkt } from "@/lib/geo/rd";

interface VeldDB extends DBSchema {
  registraties: { key: string; value: WachtendeRegistratie };
  fotos: { key: string; value: WachtendeFoto; indexes: { per_registratie: string } };
  pakketten: { key: string; value: ProjectPakket };
}

const DB_NAAM = "eijkelboom-veld";
let dbBelofte: Promise<IDBPDatabase<VeldDB>> | null = null;

export function db() {
  dbBelofte ??= openDB<VeldDB>(DB_NAAM, 1, {
    upgrade(d) {
      d.createObjectStore("registraties", { keyPath: "client_id" });
      const f = d.createObjectStore("fotos", { keyPath: "client_id" });
      f.createIndex("per_registratie", "registratie_client_id");
      d.createObjectStore("pakketten", { keyPath: "project_id" });
    },
  });
  return dbBelofte;
}

/** Wis alle lokale gegevens (bij uitloggen: privacy op gedeelde telefoons). */
export async function wisLokaleGegevens() {
  if (dbBelofte) (await dbBelofte).close();
  dbBelofte = null;
  await new Promise<void>((ok) => {
    const r = indexedDB.deleteDatabase(DB_NAAM);
    r.onsuccess = r.onerror = r.onblocked = () => ok();
  });
  if ("caches" in window) for (const k of await caches.keys()) await caches.delete(k);
}

// ---------------------------------------------------------------- wachtrij
const luisteraars = new Set<() => void>();
export function opWachtrijWijziging(fn: () => void) {
  luisteraars.add(fn);
  return () => void luisteraars.delete(fn);
}
const meld = () => luisteraars.forEach((fn) => fn());

export async function zetRegistratieInWachtrij(payload: RegistratiePayload, fotos: WachtendeFoto[]) {
  const d = await db();
  const tx = d.transaction(["registraties", "fotos"], "readwrite");
  const bestaand = await tx.objectStore("registraties").get(payload.client_id);
  await tx.objectStore("registraties").put({
    client_id: payload.client_id,
    payload,
    status: "wachtend",
    pogingen: 0,
    aangemaakt: bestaand?.aangemaakt ?? new Date().toISOString(),
  });
  for (const f of fotos) await tx.objectStore("fotos").put(f);
  await tx.done;
  meld();
}

export async function wachtrijOverzicht() {
  const d = await db();
  const [registraties, fotos] = await Promise.all([d.getAll("registraties"), d.getAll("fotos")]);
  return { registraties, fotos };
}

export async function wachtendeRegistratie(clientId: string) {
  return (await db()).get("registraties", clientId);
}

export async function verwijderUitWachtrij(clientId: string) {
  const d = await db();
  const tx = d.transaction(["registraties", "fotos"], "readwrite");
  await tx.objectStore("registraties").delete(clientId);
  for (const f of await tx.objectStore("fotos").index("per_registratie").getAll(clientId)) {
    await tx.objectStore("fotos").delete(f.client_id);
  }
  await tx.done;
  meld();
}

// ---------------------------------------------------------------- pakketten
export async function bewaarPakket(p: ProjectPakket) {
  await (await db()).put("pakketten", p);
}
export async function haalPakket(projectId: string) {
  return (await db()).get("pakketten", projectId);
}

/** Download alles wat nodig is om offline te registreren op dit project (RLS bepaalt wat zichtbaar is). */
export async function laadPakket(supabase: SupabaseClient<Database>, projectId: string): Promise<ProjectPakket> {
  const [project, posten, werkzaamheden, leden, eenheden] = await Promise.all([
    supabase.from("projecten").select("id, nummer, naam, type, adres, plaats").eq("id", projectId).single(),
    supabase
      .from("aanleg_posten")
      .select("id, code, omschrijving, eenheid, fase, begrote_hoeveelheid")
      .eq("project_id", projectId)
      .eq("actief", true)
      .order("volgorde"),
    supabase
      .from("onderhoud_werkzaamheden")
      .select("id, code, omschrijving, eenheid, hoeveelheid, frequentie_per_jaar, maanden, gebied:onderhoud_gebieden(naam)")
      .eq("project_id", projectId)
      .eq("actief", true)
      .order("volgorde"),
    supabase.from("projectleden").select("gebruiker:gebruikers(id, naam, actief)").eq("project_id", projectId),
    supabase.from("eenheden").select("code, symbool").eq("actief", true).order("volgorde"),
  ]);
  const fout = project.error ?? posten.error ?? werkzaamheden.error ?? leden.error ?? eenheden.error;
  if (fout) throw fout;
  const pakket: ProjectPakket = {
    project_id: projectId,
    project: project.data!,
    posten: (posten.data ?? []).map((p) => ({ ...p, begrote_hoeveelheid: Number(p.begrote_hoeveelheid) })),
    werkzaamheden: (werkzaamheden.data ?? []).map((w) => ({
      id: w.id,
      code: w.code,
      omschrijving: w.omschrijving,
      eenheid: w.eenheid,
      hoeveelheid: Number(w.hoeveelheid),
      frequentie_per_jaar: Number(w.frequentie_per_jaar),
      maanden: w.maanden,
      gebied: w.gebied?.naam ?? null,
    })),
    collegas: (leden.data ?? [])
      .map((l) => l.gebruiker)
      .filter((g): g is { id: string; naam: string; actief: boolean } => Boolean(g?.actief))
      .map(({ id, naam }) => ({ id, naam }))
      .sort((a, b) => a.naam.localeCompare(b.naam, "nl")),
    eenheden: eenheden.data ?? [],
    opgehaald: new Date().toISOString(),
  };
  await bewaarPakket(pakket);
  return pakket;
}

// ---------------------------------------------------------------- synchronisatie
function isNetwerkFout(e: unknown) {
  const m = String((e as { message?: string })?.message ?? e);
  return /fetch|network|Failed to fetch|Load failed|NetworkError|timeout/i.test(m);
}

let bezig: Promise<SyncResultaat> | null = null;
export interface SyncResultaat {
  verzonden: number;
  fotos: number;
  fouten: number;
  offline: boolean;
}

/** Verstuur alles uit de wachtrij. Idempotent: client_id's voorkomen dubbele registraties en foto's. */
export function synchroniseer(supabase: SupabaseClient<Database>): Promise<SyncResultaat> {
  bezig ??= (async () => {
    const r: SyncResultaat = { verzonden: 0, fotos: 0, fouten: 0, offline: false };
    const d = await db();
    try {
      for (const item of await d.getAll("registraties")) {
        const { error } = await supabase.rpc("registratie_opslaan", { p: item.payload as never });
        if (error) {
          if (isNetwerkFout(error)) throw error;
          await d.put("registraties", { ...item, status: "fout", fout: vertaalFout(error.message), pogingen: item.pogingen + 1 });
          r.fouten++;
          continue;
        }
        await d.delete("registraties", item.client_id);
        r.verzonden++;
        meld();
      }

      for (const foto of await d.getAll("fotos")) {
        // Wacht tot de bijbehorende registratie is verstuurd.
        if (foto.registratie_client_id && (await d.get("registraties", foto.registratie_client_id))) continue;
        let registratieId: string | null = null;
        if (foto.registratie_client_id) {
          const { data, error } = await supabase
            .from("registraties")
            .select("id")
            .eq("client_id", foto.registratie_client_id)
            .maybeSingle();
          if (error) throw error;
          registratieId = data?.id ?? null;
        }
        const pad = `${foto.project_id}/${foto.client_id}.jpg`;
        const thumbPad = `${foto.project_id}/${foto.client_id}_thumb.jpg`;
        const opslag = supabase.storage.from("fotos");
        for (const [p, blob] of [[pad, foto.blob], [thumbPad, foto.thumb]] as const) {
          const { error } = await opslag.upload(p, blob, { contentType: "image/jpeg", upsert: false });
          if (error && !/already exists|Duplicate/i.test(error.message)) {
            if (isNetwerkFout(error)) throw error;
            throw Object.assign(new Error(error.message), { foto: foto.client_id });
          }
        }
        const { error } = await supabase.from("fotos").upsert(
          {
            client_id: foto.client_id,
            project_id: foto.project_id,
            registratie_id: registratieId,
            post_id: foto.post_id,
            werkzaamheid_id: foto.werkzaamheid_id,
            opleverpunt_id: foto.opleverpunt_id,
            pad,
            thumb_pad: thumbPad,
            breedte: foto.breedte,
            hoogte: foto.hoogte,
            bytes: foto.bytes,
            genomen_op: foto.genomen_op,
            locatie: foto.locatie ? rdPuntEwkt(...foto.locatie) : null,
            bijschrift: foto.bijschrift || null,
            zichtbaar_opdrachtgever: foto.zichtbaar_opdrachtgever,
            gebruiker_id: (await supabase.auth.getUser()).data.user!.id,
          } as never,
          { onConflict: "client_id", ignoreDuplicates: true },
        );
        if (error) {
          if (isNetwerkFout(error)) throw error;
          await d.put("fotos", { ...foto, status: "fout", fout: vertaalFout(error.message) });
          r.fouten++;
          continue;
        }
        await d.delete("fotos", foto.client_id);
        r.fotos++;
        meld();
      }
    } catch (e) {
      if (isNetwerkFout(e)) r.offline = true;
      else r.fouten++;
    } finally {
      meld();
    }
    return r;
  })().finally(() => {
    bezig = null;
  });
  return bezig;
}

function vertaalFout(melding: string) {
  if (/niet meer worden gewijzigd|row-level security|42501/i.test(melding)) {
    return "Geweigerd: de registratie is al goedgekeurd/vergrendeld of je hebt geen rechten op dit project.";
  }
  if (/hoort niet bij het project/i.test(melding)) return "Een post of werkzaamheid bestaat niet meer op dit project.";
  return melding;
}
