import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { huidigeGebruiker } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { ActieKnop } from "@/components/actie-formulier";
import { WachtendeRegistraties } from "@/components/veld/wachtende-registraties";
import { formatAantal, formatProcent, percentage, postSignaal } from "@/lib/berekeningen/voortgang";
import { geplandAantal, maandenTekst } from "@/lib/berekeningen/planning";
import { OPLEVERPUNT_STATUS_LABEL, REGISTRATIE_STATUS_LABEL, REGISTRATIE_STATUS_STIJL } from "@/lib/labels";
import { formatDatum } from "@/lib/utils";
import { verwijderRegistratie, zetOpleverpuntStatus } from "../../acties";

function Balk({ pct, overschreden }: { pct: number; overschreden?: boolean }) {
  return (
    <div className="h-3 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
      <div className={overschreden ? "h-full bg-red-600" : "h-full bg-primary"} style={{ width: `${Math.min(100, pct)}%` }} />
    </div>
  );
}

export default async function VeldProject({ params }: PageProps<"/veld/project/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const ik = await huidigeGebruiker();
  const { data: p } = await supabase
    .from("projecten")
    .select("id, nummer, naam, type, adres, plaats, omschrijving")
    .eq("id", id)
    .maybeSingle();
  if (!p) notFound();

  const vandaag = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" }).format(new Date());
  const maandStart = `${vandaag.slice(0, 7)}-01`;
  const [voortgang, werkzaamheden, uitvoering, opleverpunten, registraties, instellingen] = await Promise.all([
    supabase.from("aanleg_post_voortgang").select("*").eq("project_id", id).order("volgorde"),
    supabase.from("onderhoud_werkzaamheden").select("id, code, omschrijving, frequentie_per_jaar, maanden, gebied:onderhoud_gebieden(naam)").eq("project_id", id).eq("actief", true).order("volgorde"),
    supabase.from("onderhoud_uitvoering_per_maand").select("werkzaamheid_id, goedgekeurd_keer, ingediend_keer").eq("project_id", id).eq("maand", maandStart),
    supabase.from("opleverpunten").select("id, nummer, omschrijving, locatie_omschrijving, status").eq("project_id", id).order("nummer"),
    supabase
      .from("registraties")
      .select("id, client_id, datum, status, aangemaakt_op, gebruiker_id, notitie, gebruiker:gebruikers!registraties_gebruiker_id_fkey(naam), registratie_uren(uren), fotos(count)")
      .eq("project_id", id)
      .order("datum", { ascending: false })
      .limit(20),
    supabase.from("app_instellingen").select("wijzigen_tot_tijd").single(),
  ]);

  const tot = instellingen.data?.wijzigen_tot_tijd?.slice(0, 5);
  const magWijzigen = (r: { status: string; gebruiker_id: string; aangemaakt_op: string }) => {
    if (r.gebruiker_id !== ik?.id || !["concept", "ingediend"].includes(r.status)) return false;
    if (!tot) return true;
    const dag = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" }).format(new Date(r.aangemaakt_op));
    const nu = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
    return dag === vandaag && nu.slice(-5) < tot;
  };

  return (
    <div className="grid gap-6">
      <div>
        <Link href="/veld" className="mb-2 inline-flex min-h-11 items-center gap-1 text-sm underline">
          <ArrowLeft className="size-4" aria-hidden /> Mijn projecten
        </Link>
        <p className="font-mono text-sm text-muted-foreground">{p.nummer}</p>
        <h1 className="text-2xl font-semibold">{p.naam}</h1>
        {(p.adres || p.plaats) && <p className="text-muted-foreground">{[p.adres, p.plaats].filter(Boolean).join(", ")}</p>}
        {p.omschrijving && <p className="mt-2">{p.omschrijving}</p>}
      </div>

      <Link
        href={`/veld/project/${p.id}/registratie`}
        className="flex min-h-16 items-center justify-center gap-2 rounded-xl bg-primary text-xl font-semibold text-primary-foreground active:opacity-90"
      >
        <Plus className="size-7" aria-hidden /> Nieuwe registratie
      </Link>

      <section className="grid gap-2">
        <h2 className="text-lg font-semibold">Mijn registraties</h2>
        <WachtendeRegistraties projectId={p.id} />
        <ul className="grid gap-2" data-testid="registraties-lijst">
          {(registraties.data ?? []).map((r) => (
            <li key={r.id} className="rounded-xl border-2 bg-card p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{formatDatum(r.datum)}</span>
                <Badge variant={REGISTRATIE_STATUS_STIJL[r.status]}>{REGISTRATIE_STATUS_LABEL[r.status]}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {r.gebruiker?.naam} · {formatAantal(r.registratie_uren.reduce((s, u) => s + Number(u.uren), 0))} uur · {r.fotos[0]?.count ?? 0} foto&apos;s
              </p>
              {r.notitie && <p className="mt-1 line-clamp-2 text-sm">{r.notitie}</p>}
              {magWijzigen(r) && (
                <div className="mt-2 flex gap-2">
                  <Link href={`/veld/project/${p.id}/registratie#client=${r.client_id}`} className="flex min-h-11 items-center rounded-lg border-2 px-4 font-medium">
                    Wijzigen
                  </Link>
                  <ActieKnop actie={verwijderRegistratie.bind(null, r.id)} variant="ghost" size="default" bevestiging="Deze registratie verwijderen?">
                    Verwijderen
                  </ActieKnop>
                </div>
              )}
            </li>
          ))}
          {(registraties.data ?? []).length === 0 && <li className="text-muted-foreground">Nog geen registraties.</li>}
        </ul>
      </section>

      {p.type === "aanleg" && (voortgang.data ?? []).length > 0 && (
        <section className="grid gap-2">
          <h2 className="text-lg font-semibold">Voortgang posten</h2>
          <ul className="grid gap-2 rounded-xl border-2 bg-card p-3">
            {(voortgang.data ?? []).map((v) => {
              const uitgevoerd = Number(v.goedgekeurd) + Number(v.ingediend);
              const pct = percentage(uitgevoerd, Number(v.begrote_hoeveelheid)) ?? 0;
              return (
                <li key={v.post_id} className="grid gap-1 text-sm">
                  <div className="flex justify-between gap-2">
                    <span>
                      <span className="font-mono text-muted-foreground">{v.code}</span> {v.omschrijving}
                    </span>
                    <span className="whitespace-nowrap font-medium">{formatProcent(pct)}</span>
                  </div>
                  <Balk pct={pct} overschreden={postSignaal(uitgevoerd, Number(v.begrote_hoeveelheid)) === "overschreden"} />
                  <span className="text-xs text-muted-foreground">
                    {formatAantal(uitgevoerd)} van {formatAantal(Number(v.begrote_hoeveelheid))} {v.eenheid}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {p.type === "onderhoud" && (
        <section className="grid gap-2">
          <h2 className="text-lg font-semibold">Planning deze maand</h2>
          <ul className="grid gap-2 rounded-xl border-2 bg-card p-3">
            {(werkzaamheden.data ?? []).map((w) => {
              const gepland = geplandAantal({ frequentie_per_jaar: Number(w.frequentie_per_jaar), maanden: w.maanden }, maandStart, `${vandaag.slice(0, 7)}-28`);
              const u = (uitvoering.data ?? []).find((x) => x.werkzaamheid_id === w.id);
              const gedaan = Number(u?.goedgekeurd_keer ?? 0) + Number(u?.ingediend_keer ?? 0);
              return (
                <li key={w.id} className="flex justify-between gap-2 text-sm">
                  <span>
                    {w.omschrijving}
                    <span className="block text-xs text-muted-foreground">
                      {w.gebied?.naam && `${w.gebied.naam} · `}
                      {maandenTekst(w.maanden)}
                    </span>
                  </span>
                  <span className="whitespace-nowrap font-medium">
                    {formatAantal(gedaan)} / {formatAantal(Math.round(gepland * 10) / 10, 1)}×
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {(opleverpunten.data ?? []).length > 0 && (
        <section className="grid gap-2">
          <h2 className="text-lg font-semibold">Opleverpunten</h2>
          <ul className="grid gap-2">
            {(opleverpunten.data ?? []).map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-2 rounded-xl border-2 bg-card p-3">
                <span>
                  <span className="font-medium">
                    {o.nummer}. {o.omschrijving}
                  </span>
                  {o.locatie_omschrijving && <span className="block text-sm text-muted-foreground">{o.locatie_omschrijving}</span>}
                  <span className="text-sm">{OPLEVERPUNT_STATUS_LABEL[o.status]}</span>
                </span>
                {o.status !== "gereed" && (
                  <ActieKnop actie={zetOpleverpuntStatus.bind(null, o.id, "gereed")} variant="default" size="default">
                    Gereed
                  </ActieKnop>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
