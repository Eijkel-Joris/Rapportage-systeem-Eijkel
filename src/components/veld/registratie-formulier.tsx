"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Camera, Check, MapPin, Minus, Plus, Search, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { haalPakket, laadPakket, synchroniseer, wachtendeRegistratie, zetRegistratieInWachtrij } from "@/lib/veld/wachtrij";
import { huidigeLocatieRd, verwerkFoto } from "@/lib/veld/foto";
import { parseGetal } from "@/lib/import/posten";
import { formatAantal } from "@/lib/berekeningen/voortgang";
import { maandenTekst } from "@/lib/berekeningen/planning";
import type { ProjectPakket, RegistratiePayload, WachtendeFoto } from "@/lib/veld/types";
import { cn } from "@/lib/utils";

const WEER = ["", "Zonnig", "Bewolkt", "Lichte regen", "Regen", "Wind", "Vorst", "Sneeuw"];

interface FotoInvoer {
  client_id: string;
  voorbeeld: string;
  data: Omit<WachtendeFoto, "registratie_client_id" | "project_id" | "status" | "aangemaakt" | "client_id">;
}

function vandaag() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" }).format(new Date());
}

function Getalveld({
  waarde,
  onWijzig,
  label,
  stap = 1,
  testid,
}: {
  waarde: string;
  onWijzig: (v: string) => void;
  label: string;
  stap?: number;
  testid?: string;
}) {
  const verhoog = (d: number) => {
    const n = Math.max(0, (parseGetal(waarde) ?? 0) + d);
    onWijzig(String(Math.round(n * 100) / 100).replace(".", ","));
  };
  return (
    <div className="flex items-center gap-1">
      <button type="button" aria-label={`${label} verlagen`} onClick={() => verhoog(-stap)} className="flex size-12 items-center justify-center rounded-lg border-2 bg-card active:bg-accent">
        <Minus className="size-5" aria-hidden />
      </button>
      <input
        aria-label={label}
        data-testid={testid}
        inputMode="decimal"
        value={waarde}
        onChange={(e) => onWijzig(e.target.value)}
        placeholder="0"
        className="h-12 w-24 rounded-lg border-2 bg-background text-center text-lg font-semibold"
      />
      <button type="button" aria-label={`${label} verhogen`} onClick={() => verhoog(stap)} className="flex size-12 items-center justify-center rounded-lg border-2 bg-card active:bg-accent">
        <Plus className="size-5" aria-hidden />
      </button>
    </div>
  );
}

function Sectie({ titel, children, telling }: { titel: string; children: React.ReactNode; telling?: number }) {
  return (
    <section className="grid min-w-0 gap-3 rounded-xl border-2 bg-card p-4">
      <h2 className="flex items-center justify-between text-lg font-semibold">
        {titel}
        {telling ? <span className="rounded-full bg-primary px-2 text-sm text-primary-foreground">{telling}</span> : null}
      </h2>
      {children}
    </section>
  );
}

export function RegistratieFormulier({
  projectId,
  gebruikerId,
}: {
  projectId: string;
  gebruikerId: string;
}) {
  const router = useRouter();
  const [pakket, setPakket] = useState<ProjectPakket | null>(null);
  const [laadfout, setLaadfout] = useState<string | null>(null);
  const [clientId, setClientId] = useState<string>(() => crypto.randomUUID());
  const [bewerken, setBewerken] = useState(false);

  const [datum, setDatum] = useState(vandaag);
  const [weer, setWeer] = useState("");
  const [ploeg, setPloeg] = useState("");
  const [notitie, setNotitie] = useState("");
  const [uren, setUren] = useState<Record<string, string>>({ [gebruikerId]: "" });
  const [hoeveelheden, setHoeveelheden] = useState<Record<string, string>>({});
  const [uitvoeringen, setUitvoeringen] = useState<Record<string, string>>({});
  const [materieel, setMaterieel] = useState<{ omschrijving: string; uren: string }[]>([]);
  const [materialen, setMaterialen] = useState<{ omschrijving: string; hoeveelheid: string; eenheid: string }[]>([]);
  const [fotos, setFotos] = useState<FotoInvoer[]>([]);
  const [zoek, setZoek] = useState("");
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [offlineOpgeslagen, setOfflineOpgeslagen] = useState(false);

  // Pakket: eerst lokaal (offline), daarna verversen als er verbinding is.
  useEffect(() => {
    let actief = true;
    (async () => {
      const lokaal = await haalPakket(projectId);
      if (lokaal && actief) setPakket(lokaal);
      if (navigator.onLine) {
        try {
          const vers = await laadPakket(createClient(), projectId);
          if (actief) setPakket(vers);
        } catch {
          if (!lokaal && actief) setLaadfout("Projectgegevens konden niet worden geladen.");
        }
      } else if (!lokaal && actief) {
        setLaadfout("Dit project is nog niet op deze telefoon opgeslagen. Open het één keer met verbinding.");
      }
    })();
    return () => {
      actief = false;
    };
  }, [projectId]);

  // Bestaande registratie bewerken (#client=<uuid>): uit de wachtrij of van de server.
  useEffect(() => {
    const m = window.location.hash.match(/client=([0-9a-f-]{36})/);
    if (!m) return;
    const id = m[1];
    (async () => {
      let p: RegistratiePayload | null = (await wachtendeRegistratie(id))?.payload ?? null;
      if (!p && navigator.onLine) {
        const { data } = await createClient()
          .from("registraties")
          .select("client_id, project_id, datum, status, ploeg, weer, notitie, registratie_uren(gebruiker_id, uren), registratie_materieel(omschrijving, uren), registratie_materialen(omschrijving, hoeveelheid, eenheid), registratie_hoeveelheden(post_id, hoeveelheid, opmerking), uitvoeringen(werkzaamheid_id, aantal_keer, hoeveelheid, opmerking)")
          .eq("client_id", id)
          .maybeSingle();
        if (data) {
          p = {
            client_id: data.client_id,
            project_id: data.project_id,
            datum: data.datum,
            status: data.status === "concept" ? "concept" : "ingediend",
            ploeg: data.ploeg ?? "",
            weer: data.weer ?? "",
            notitie: data.notitie ?? "",
            uren: data.registratie_uren.map((u) => ({ gebruiker_id: u.gebruiker_id, uren: Number(u.uren) })),
            materieel: data.registratie_materieel.map((u) => ({ omschrijving: u.omschrijving, uren: u.uren === null ? null : Number(u.uren) })),
            materialen: data.registratie_materialen.map((u) => ({ ...u, hoeveelheid: Number(u.hoeveelheid) })),
            hoeveelheden: data.registratie_hoeveelheden.map((h) => ({ post_id: h.post_id, hoeveelheid: Number(h.hoeveelheid), opmerking: h.opmerking ?? undefined })),
            uitvoeringen: data.uitvoeringen.map((u) => ({ werkzaamheid_id: u.werkzaamheid_id, aantal_keer: Number(u.aantal_keer) })),
          };
        }
      }
      if (!p) return;
      const nl = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(n).replace(".", ","));
      setClientId(p.client_id);
      setBewerken(true);
      setDatum(p.datum);
      setWeer(p.weer ?? "");
      setPloeg(p.ploeg ?? "");
      setNotitie(p.notitie ?? "");
      setUren(Object.fromEntries(p.uren.map((u) => [u.gebruiker_id, nl(u.uren)])));
      setHoeveelheden(Object.fromEntries(p.hoeveelheden.map((h) => [h.post_id, nl(h.hoeveelheid)])));
      setUitvoeringen(Object.fromEntries(p.uitvoeringen.map((u) => [u.werkzaamheid_id, nl(u.aantal_keer)])));
      setMaterieel(p.materieel.map((m) => ({ omschrijving: m.omschrijving, uren: nl(m.uren) })));
      setMaterialen(p.materialen.map((m) => ({ ...m, hoeveelheid: nl(m.hoeveelheid) })));
    })();
  }, []);

  const postenGefilterd = useMemo(() => {
    const z = zoek.trim().toLowerCase();
    return (pakket?.posten ?? []).filter((p) => !z || `${p.code} ${p.omschrijving}`.toLowerCase().includes(z));
  }, [pakket, zoek]);

  const maand = Number(datum.slice(5, 7));
  const werkzaamhedenGesorteerd = useMemo(
    () =>
      [...(pakket?.werkzaamheden ?? [])].sort(
        (a, b) => Number(b.maanden.includes(maand)) - Number(a.maanden.includes(maand)),
      ),
    [pakket, maand],
  );

  async function voegFotosToe(bestanden: File[]) {
    if (!bestanden.length) return;
    // GPS parallel ophalen; EXIF-GPS van de foto zelf heeft voorrang.
    const gpsBelofte = Promise.race([huidigeLocatieRd(5000), new Promise<null>((ok) => setTimeout(() => ok(null), 5500))]);
    for (const bestand of bestanden) {
      try {
        const v = await verwerkFoto(bestand);
        const gps = v.locatie ? null : await gpsBelofte;
        setFotos((f) => [
          ...f,
          {
            client_id: crypto.randomUUID(),
            voorbeeld: URL.createObjectURL(v.thumb),
            data: {
              blob: v.blob,
              thumb: v.thumb,
              breedte: v.breedte,
              hoogte: v.hoogte,
              bytes: v.blob.size,
              genomen_op: v.genomen_op ?? new Date().toISOString(),
              locatie: v.locatie ?? gps,
              bijschrift: "",
              zichtbaar_opdrachtgever: true,
              post_id: null,
              werkzaamheid_id: null,
              opleverpunt_id: null,
            },
          },
        ]);
      } catch {
        toast.error(`Foto ${bestand.name} kon niet worden verwerkt.`);
      }
    }
  }

  function bouwPayload(status: "concept" | "ingediend"): RegistratiePayload | string {
    const getal = (s: string) => parseGetal(s) ?? 0;
    const urenLijst = Object.entries(uren)
      .map(([gebruiker_id, v]) => ({ gebruiker_id, uren: getal(v) }))
      .filter((u) => u.uren > 0);
    if (urenLijst.some((u) => u.uren > 24)) return "Meer dan 24 uur op één dag is niet mogelijk.";
    const hoev = Object.entries(hoeveelheden)
      .map(([post_id, v]) => ({ post_id, hoeveelheid: getal(v) }))
      .filter((h) => h.hoeveelheid !== 0);
    const uitv = Object.entries(uitvoeringen)
      .map(([werkzaamheid_id, v]) => ({ werkzaamheid_id, aantal_keer: getal(v) }))
      .filter((u) => u.aantal_keer > 0);
    if (status === "ingediend" && urenLijst.length === 0 && hoev.length === 0 && uitv.length === 0 && !notitie.trim() && fotos.length === 0) {
      return "Vul minimaal uren, een hoeveelheid, een notitie of een foto in.";
    }
    if (datum > vandaag()) return "De datum ligt in de toekomst.";
    return {
      client_id: clientId,
      project_id: projectId,
      datum,
      status,
      ploeg: ploeg.trim(),
      weer,
      notitie: notitie.trim(),
      uren: urenLijst,
      materieel: materieel.filter((m) => m.omschrijving.trim()).map((m) => ({ omschrijving: m.omschrijving.trim(), uren: parseGetal(m.uren) })),
      materialen: materialen
        .filter((m) => m.omschrijving.trim() && getal(m.hoeveelheid) > 0)
        .map((m) => ({ omschrijving: m.omschrijving.trim(), hoeveelheid: getal(m.hoeveelheid), eenheid: m.eenheid })),
      hoeveelheden: hoev,
      uitvoeringen: uitv,
    };
  }

  async function opslaan(status: "concept" | "ingediend") {
    setFout(null);
    const payload = bouwPayload(status);
    if (typeof payload === "string") return setFout(payload);
    setBezig(true);
    try {
      const nu = new Date().toISOString();
      await zetRegistratieInWachtrij(
        payload,
        fotos.map((f) => ({
          ...f.data,
          client_id: f.client_id,
          project_id: projectId,
          registratie_client_id: clientId,
          status: "wachtend",
          aangemaakt: nu,
        })),
      );
      const r = navigator.onLine ? await synchroniseer(createClient()) : null;
      if (!r || r.offline) {
        // Zonder bereik niet navigeren: duidelijk bevestigen en op de pagina blijven.
        setOfflineOpgeslagen(true);
        window.scrollTo({ top: 0 });
        return;
      }
      if (r.fouten > 0) toast.error("Opgeslagen op je telefoon, maar verzenden is mislukt. Zie Mijn registraties.");
      else toast.success(status === "concept" ? "Concept opgeslagen." : "Registratie verzonden.");
      router.push(`/veld/project/${projectId}`);
      router.refresh();
    } catch (e) {
      setFout(`Opslaan mislukt: ${(e as Error).message}`);
    } finally {
      setBezig(false);
    }
  }

  if (offlineOpgeslagen) {
    return (
      <div className="grid gap-4 rounded-xl border-2 border-amber-500 bg-amber-50 p-5" role="status" data-testid="offline-opgeslagen">
        <h1 className="text-xl font-semibold">Opgeslagen op je telefoon</h1>
        <p>Er is nu geen verbinding. Je registratie en foto&apos;s worden automatisch verzonden zodra er weer bereik is. Je hoeft de app daarvoor niet open te houden op deze pagina.</p>
        <button type="button" onClick={() => window.location.reload()} className="min-h-14 rounded-lg bg-primary text-lg font-semibold text-primary-foreground">
          Nog een registratie
        </button>
        <a href={`/veld/project/${projectId}`} className="flex min-h-14 items-center justify-center rounded-lg border-2 font-semibold">
          Terug naar project
        </a>
      </div>
    );
  }

  if (laadfout) return <p className="rounded-xl border-2 border-red-300 bg-red-50 p-4 text-red-900">{laadfout}</p>;
  if (!pakket) return <p className="text-muted-foreground">Project laden…</p>;

  const collegas = pakket.collegas.filter((c) => !(c.id in uren));
  const aantalHoev = Object.values(hoeveelheden).filter((v) => (parseGetal(v) ?? 0) !== 0).length;
  const aantalUitv = Object.values(uitvoeringen).filter((v) => (parseGetal(v) ?? 0) > 0).length;

  return (
    <form
      className="grid min-w-0 gap-4 [&_input]:min-w-0 [&_select]:min-w-0 [&_select]:max-w-full [&_div]:min-w-0 [&_label]:min-w-0 [&_li]:min-w-0"
      onSubmit={(e) => {
        e.preventDefault();
        void opslaan("ingediend");
      }}
    >
      <div>
        <p className="font-mono text-sm text-muted-foreground">{pakket.project.nummer}</p>
        <h1 className="text-2xl font-semibold">{bewerken ? "Registratie wijzigen" : "Nieuwe registratie"}</h1>
        <p className="text-muted-foreground">{pakket.project.naam}</p>
      </div>

      <Sectie titel="Dag">
        <label className="grid gap-1 text-sm font-medium">
          Datum
          <input type="date" value={datum} max={vandaag()} onChange={(e) => setDatum(e.target.value)} className="h-12 w-full rounded-lg border-2 bg-background px-3 text-base" required />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 text-sm font-medium">
            Weer
            <select value={weer} onChange={(e) => setWeer(e.target.value)} className="h-12 rounded-lg border-2 bg-background px-2 text-base">
              {WEER.map((w) => (
                <option key={w} value={w}>
                  {w || "–"}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Ploeg
            <input value={ploeg} onChange={(e) => setPloeg(e.target.value)} placeholder="bijv. Ploeg 2" className="h-12 rounded-lg border-2 bg-background px-3 text-base" />
          </label>
        </div>
      </Sectie>

      <Sectie titel="Uren">
        {Object.keys(uren).map((id) => {
          const naam = id === gebruikerId ? "Ik" : pakket.collegas.find((c) => c.id === id)?.naam ?? "Collega";
          return (
            <div key={id} className="flex items-center justify-between gap-2">
              <span className="font-medium">{naam}</span>
              <div className="flex items-center gap-1">
                <Getalveld label={`Uren ${naam}`} testid={id === gebruikerId ? "uren-ik" : undefined} waarde={uren[id]} stap={0.5} onWijzig={(v) => setUren((u) => ({ ...u, [id]: v }))} />
                {id !== gebruikerId && (
                  <button type="button" aria-label={`${naam} verwijderen`} className="flex size-11 items-center justify-center" onClick={() => setUren((u) => Object.fromEntries(Object.entries(u).filter(([k]) => k !== id)))}>
                    <Trash2 className="size-5" aria-hidden />
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {collegas.length > 0 && (
          <select
            aria-label="Collega toevoegen"
            value=""
            onChange={(e) => e.target.value && setUren((u) => ({ ...u, [e.target.value]: "" }))}
            className="h-12 rounded-lg border-2 border-dashed bg-background px-2 text-base"
          >
            <option value="">+ Collega toevoegen</option>
            {collegas.map((c) => (
              <option key={c.id} value={c.id}>
                {c.naam}
              </option>
            ))}
          </select>
        )}
      </Sectie>

      {pakket.project.type === "aanleg" && (
        <Sectie titel="Hoeveelheden" telling={aantalHoev}>
          <div className="relative">
            <Search className="absolute top-3.5 left-3 size-5 text-muted-foreground" aria-hidden />
            <input
              type="search"
              value={zoek}
              onChange={(e) => setZoek(e.target.value)}
              placeholder="Zoek post (code of omschrijving)"
              aria-label="Zoek post"
              className="h-12 w-full rounded-lg border-2 bg-background pr-3 pl-10 text-base"
            />
          </div>
          <ul className="grid gap-2">
            {postenGefilterd.map((p) => (
              <li key={p.id} className="grid gap-2 rounded-lg border p-3" data-testid={`post-${p.code}`}>
                <div>
                  <span className="font-mono text-sm text-muted-foreground">{p.code}</span> <span className="font-medium">{p.omschrijving}</span>
                  <p className="text-xs text-muted-foreground">
                    Begroot {formatAantal(p.begrote_hoeveelheid)} {pakket.eenheden.find((e) => e.code === p.eenheid)?.symbool ?? p.eenheid}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Getalveld label={`Hoeveelheid ${p.code}`} waarde={hoeveelheden[p.id] ?? ""} onWijzig={(v) => setHoeveelheden((h) => ({ ...h, [p.id]: v }))} />
                  <span className="text-base">{pakket.eenheden.find((e) => e.code === p.eenheid)?.symbool ?? p.eenheid}</span>
                </div>
              </li>
            ))}
            {postenGefilterd.length === 0 && <li className="text-muted-foreground">Geen posten gevonden.</li>}
          </ul>
        </Sectie>
      )}

      {pakket.project.type === "onderhoud" && (
        <Sectie titel="Uitgevoerde werkzaamheden" telling={aantalUitv}>
          <ul className="grid gap-2">
            {werkzaamhedenGesorteerd.map((w) => {
              const gedaan = (parseGetal(uitvoeringen[w.id] ?? "") ?? 0) > 0;
              return (
                <li key={w.id} className={cn("grid gap-2 rounded-lg border p-3", !w.maanden.includes(maand) && "opacity-70")}>
                  <button
                    type="button"
                    onClick={() => setUitvoeringen((u) => ({ ...u, [w.id]: gedaan ? "" : "1" }))}
                    className="flex min-h-12 items-center gap-3 text-left"
                    aria-pressed={gedaan}
                  >
                    <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-md border-2", gedaan && "border-primary bg-primary text-primary-foreground")}>
                      {gedaan && <Check className="size-5" aria-hidden />}
                    </span>
                    <span>
                      <span className="font-medium">{w.omschrijving}</span>
                      <span className="block text-xs text-muted-foreground">
                        {w.gebied && `${w.gebied} · `}
                        {formatAantal(w.frequentie_per_jaar)}× per jaar · {maandenTekst(w.maanden)}
                      </span>
                    </span>
                  </button>
                  {gedaan && (
                    <div className="flex items-center gap-2 pl-11">
                      <Getalveld label={`Aantal keer ${w.code}`} waarde={uitvoeringen[w.id]} onWijzig={(v) => setUitvoeringen((u) => ({ ...u, [w.id]: v }))} />
                      <span>keer</span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Sectie>
      )}

      <Sectie titel="Materieel en materiaal">
        {materieel.map((m, i) => (
          <div key={`mt${i}`} className="flex gap-2">
            <input aria-label="Materieel" value={m.omschrijving} onChange={(e) => setMaterieel((l) => l.map((x, j) => (j === i ? { ...x, omschrijving: e.target.value } : x)))} placeholder="Materieel, bijv. minigraver" className="h-12 flex-1 rounded-lg border-2 bg-background px-3 text-base" />
            <input aria-label="Uren materieel" inputMode="decimal" value={m.uren} onChange={(e) => setMaterieel((l) => l.map((x, j) => (j === i ? { ...x, uren: e.target.value } : x)))} placeholder="uur" className="h-12 w-20 rounded-lg border-2 bg-background text-center text-base" />
            <button type="button" aria-label="Verwijderen" onClick={() => setMaterieel((l) => l.filter((_, j) => j !== i))} className="flex size-12 items-center justify-center"><Trash2 className="size-5" aria-hidden /></button>
          </div>
        ))}
        {materialen.map((m, i) => (
          <div key={`ml${i}`} className="flex gap-2">
            <input aria-label="Materiaal" value={m.omschrijving} onChange={(e) => setMaterialen((l) => l.map((x, j) => (j === i ? { ...x, omschrijving: e.target.value } : x)))} placeholder="Materiaal, bijv. split" className="h-12 min-w-0 flex-1 rounded-lg border-2 bg-background px-3 text-base" />
            <input aria-label="Hoeveelheid materiaal" inputMode="decimal" value={m.hoeveelheid} onChange={(e) => setMaterialen((l) => l.map((x, j) => (j === i ? { ...x, hoeveelheid: e.target.value } : x)))} className="h-12 w-16 rounded-lg border-2 bg-background text-center text-base" />
            <select aria-label="Eenheid materiaal" value={m.eenheid} onChange={(e) => setMaterialen((l) => l.map((x, j) => (j === i ? { ...x, eenheid: e.target.value } : x)))} className="h-12 w-20 rounded-lg border-2 bg-background text-base">
              {pakket.eenheden.map((e) => <option key={e.code} value={e.code}>{e.symbool}</option>)}
            </select>
            <button type="button" aria-label="Verwijderen" onClick={() => setMaterialen((l) => l.filter((_, j) => j !== i))} className="flex size-12 items-center justify-center"><Trash2 className="size-5" aria-hidden /></button>
          </div>
        ))}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setMaterieel((l) => [...l, { omschrijving: "", uren: "" }])} className="min-h-12 rounded-lg border-2 border-dashed">+ Materieel</button>
          <button type="button" onClick={() => setMaterialen((l) => [...l, { omschrijving: "", hoeveelheid: "", eenheid: "ton" }])} className="min-h-12 rounded-lg border-2 border-dashed">+ Materiaal</button>
        </div>
      </Sectie>

      <Sectie titel="Foto's" telling={fotos.length}>
        <label className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary text-lg font-semibold text-primary-foreground active:opacity-90">
          <Camera className="size-6" aria-hidden /> Foto maken of kiezen
          <input type="file" accept="image/*" multiple className="sr-only" data-testid="foto-invoer" onChange={(e) => { const lijst = Array.from(e.target.files ?? []); e.target.value = ""; void voegFotosToe(lijst); }} />
        </label>
        <ul className="grid gap-3">
          {fotos.map((f) => (
            <li key={f.client_id} className="flex gap-3 rounded-lg border p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.voorbeeld} alt="" className="size-20 shrink-0 rounded object-cover" />
              <div className="grid flex-1 gap-2">
                <input
                  aria-label="Bijschrift"
                  value={f.data.bijschrift}
                  onChange={(e) => setFotos((l) => l.map((x) => (x.client_id === f.client_id ? { ...x, data: { ...x.data, bijschrift: e.target.value } } : x)))}
                  placeholder="Bijschrift"
                  className="h-11 rounded-lg border-2 bg-background px-2 text-base"
                />
                {pakket.project.type === "aanleg" && pakket.posten.length > 0 && (
                  <select
                    aria-label="Koppel aan post"
                    value={f.data.post_id ?? ""}
                    onChange={(e) => setFotos((l) => l.map((x) => (x.client_id === f.client_id ? { ...x, data: { ...x.data, post_id: e.target.value || null } } : x)))}
                    className="h-11 w-full rounded-lg border-2 bg-background text-sm"
                  >
                    <option value="">Geen post</option>
                    {pakket.posten.map((p) => <option key={p.id} value={p.id}>{p.code} {p.omschrijving}</option>)}
                  </select>
                )}
                <div className="flex items-center justify-between gap-2 text-sm">
                  <label className="flex min-h-11 items-center gap-2">
                    <input type="checkbox" className="size-5" checked={f.data.zichtbaar_opdrachtgever} onChange={(e) => setFotos((l) => l.map((x) => (x.client_id === f.client_id ? { ...x, data: { ...x.data, zichtbaar_opdrachtgever: e.target.checked } } : x)))} />
                    Zichtbaar voor opdrachtgever
                  </label>
                  <span className="flex items-center gap-1 text-muted-foreground" title={f.data.locatie ? "Locatie bekend" : "Geen locatie"}>
                    <MapPin className={cn("size-4", f.data.locatie ? "text-primary" : "opacity-40")} aria-hidden />
                    {f.data.locatie ? "GPS" : "–"}
                  </span>
                  <button type="button" aria-label="Foto verwijderen" onClick={() => setFotos((l) => l.filter((x) => x.client_id !== f.client_id))} className="flex size-11 items-center justify-center"><Trash2 className="size-5" aria-hidden /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Sectie>

      <Sectie titel="Notitie">
        <textarea aria-label="Notitie" value={notitie} onChange={(e) => setNotitie(e.target.value)} rows={4} placeholder="Wat is er gedaan, bijzonderheden, afwijkingen…" className="rounded-lg border-2 bg-background p-3 text-base" />
        <p className="text-xs text-muted-foreground">Na goedkeuring is de notitie zichtbaar voor de opdrachtgever.</p>
      </Sectie>

      {fout && <p role="alert" className="rounded-lg border-2 border-red-400 bg-red-50 p-3 font-medium text-red-900">{fout}</p>}

      <div className="sticky bottom-0 z-20 -mx-4 border-t-2 bg-background p-3">
        <div className="grid grid-cols-[1fr_2fr] gap-2">
          <button type="button" disabled={bezig} onClick={() => void opslaan("concept")} className="min-h-14 rounded-lg border-2 font-semibold disabled:opacity-50">
            Concept
          </button>
          <button type="submit" disabled={bezig} className="min-h-14 rounded-lg bg-primary text-lg font-semibold text-primary-foreground disabled:opacity-50">
            {bezig ? "Opslaan…" : "Indienen"}
          </button>
        </div>
      </div>
    </form>
  );
}
