import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ActieFormulier, ActieKnop } from "@/components/actie-formulier";
import { REGISTRATIE_STATUS_LABEL, REGISTRATIE_STATUS_STIJL } from "@/lib/labels";
import { formatAantal } from "@/lib/berekeningen/voortgang";
import { formatDatum, formatDatumTijd } from "@/lib/utils";
import { metSignedUrls } from "@/lib/fotos";
import { corrigeerRegistratie, zetFotoZichtbaar, zetRegistratieStatus } from "../acties";

export const metadata: Metadata = { title: "Registratie" };

const nl = (n: number | string | null | undefined) => (n === null || n === undefined ? "" : String(n).replace(".", ","));

export default async function RegistratieDetail({ params }: PageProps<"/beheer/registraties/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: r } = await supabase
    .from("registraties")
    .select(
      `*, project:projecten(id, nummer, naam, type),
       gebruiker:gebruikers!registraties_gebruiker_id_fkey(naam),
       goedkeurder:gebruikers!registraties_goedgekeurd_door_fkey(naam),
       registratie_uren(gebruiker_id, uren, gebruiker:gebruikers(naam)),
       registratie_hoeveelheden(post_id, hoeveelheid, eenheid, opmerking, post:aanleg_posten(code, omschrijving)),
       uitvoeringen(werkzaamheid_id, aantal_keer, werkzaamheid:onderhoud_werkzaamheden(code, omschrijving)),
       registratie_materieel(omschrijving, uren),
       registratie_materialen(omschrijving, hoeveelheid, eenheid),
       fotos(id, pad, thumb_pad, bijschrift, genomen_op, zichtbaar_opdrachtgever)`,
    )
    .eq("id", id)
    .maybeSingle();
  if (!r || !r.project) notFound();

  const [posten, werkzaamheden, leden, audit, fotos] = await Promise.all([
    supabase.from("aanleg_posten").select("id, code, omschrijving, eenheid").eq("project_id", r.project.id).order("volgorde"),
    supabase.from("onderhoud_werkzaamheden").select("id, code, omschrijving").eq("project_id", r.project.id).order("volgorde"),
    supabase.from("projectleden").select("gebruiker:gebruikers(id, naam)").eq("project_id", r.project.id),
    supabase
      .from("audit_log")
      .select("id, tijdstip, tabel, actie, gewijzigde_velden, oud, nieuw, gebruiker:gebruikers(naam)")
      .or(`and(tabel.eq.registraties,rij_id.eq.${id}),nieuw->>registratie_id.eq.${id},oud->>registratie_id.eq.${id}`)
      .order("tijdstip", { ascending: false })
      .limit(30),
    metSignedUrls(supabase, r.fotos),
  ]);

  const vergrendeld = r.status === "vergrendeld";
  const hoev = new Map(r.registratie_hoeveelheden.map((h) => [h.post_id, h]));
  const uitv = new Map(r.uitvoeringen.map((u) => [u.werkzaamheid_id, u]));
  const urenMensen = new Map<string, { naam: string; uren: number | null }>();
  for (const u of r.registratie_uren) urenMensen.set(u.gebruiker_id, { naam: u.gebruiker?.naam ?? "?", uren: Number(u.uren) });
  for (const l of leden.data ?? []) if (l.gebruiker && !urenMensen.has(l.gebruiker.id)) urenMensen.set(l.gebruiker.id, { naam: l.gebruiker.naam, uren: null });

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">
            <Link href={`/beheer/projecten/${r.project.id}/registraties`} className="underline">
              {r.project.nummer} · {r.project.naam}
            </Link>
          </p>
          <h1 className="text-2xl font-semibold">Registratie {formatDatum(r.datum)}</h1>
          <p className="text-muted-foreground">
            Door {r.gebruiker?.naam} · ingediend {formatDatumTijd(r.ingediend_op)}
            {r.weer && ` · ${r.weer}`}
            {r.ploeg && ` · ${r.ploeg}`}
          </p>
          {r.goedgekeurd_op && (
            <p className="text-sm text-muted-foreground">
              Goedgekeurd door {r.goedkeurder?.naam} op {formatDatumTijd(r.goedgekeurd_op)}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={REGISTRATIE_STATUS_STIJL[r.status]} data-testid="registratie-status">{REGISTRATIE_STATUS_LABEL[r.status]}</Badge>
          {(r.status === "ingediend" || r.status === "concept") && (
            <ActieKnop actie={zetRegistratieStatus.bind(null, r.id, "goedgekeurd")} variant="default" size="default">
              Goedkeuren
            </ActieKnop>
          )}
          {r.status === "goedgekeurd" && (
            <>
              <ActieKnop actie={zetRegistratieStatus.bind(null, r.id, "ingediend")}>Goedkeuring intrekken</ActieKnop>
              <ActieKnop actie={zetRegistratieStatus.bind(null, r.id, "vergrendeld")}>Vergrendelen</ActieKnop>
            </>
          )}
          {vergrendeld && (
            <ActieKnop actie={zetRegistratieStatus.bind(null, r.id, "goedgekeurd")} bevestiging="Registratie ontgrendelen om te corrigeren?">
              Ontgrendelen
            </ActieKnop>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Uren en hoeveelheden</CardTitle>
          <CardDescription>
            {vergrendeld ? "Vergrendeld: ontgrendel om te corrigeren." : "Wijzig waarden en sla op; elke correctie komt in het auditlog."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ActieFormulier actie={corrigeerRegistratie.bind(null, r.id)} knop="Correctie opslaan">
            <fieldset disabled={vergrendeld} className="grid gap-6 disabled:opacity-70">
              <div>
                <h3 className="mb-2 font-medium">Uren</h3>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {[...urenMensen.entries()].map(([gid, m]) => (
                    <label key={gid} className="flex items-center justify-between gap-2 rounded border p-2 text-sm">
                      {m.naam}
                      <Input name={`uren:${gid}`} defaultValue={nl(m.uren)} inputMode="decimal" className="w-24 text-right" aria-label={`Uren ${m.naam}`} />
                    </label>
                  ))}
                </div>
              </div>
              {r.project.type === "aanleg" && (
                <div>
                  <h3 className="mb-2 font-medium">Hoeveelheden</h3>
                  <table className="w-full text-sm">
                    <tbody>
                      {(posten.data ?? []).map((p) => {
                        const h = hoev.get(p.id);
                        return (
                          <tr key={p.id} className={h ? "border-b bg-secondary/40" : "border-b"}>
                            <td className="p-1 font-mono">{p.code}</td>
                            <td className="p-1">
                              {p.omschrijving}
                              {h?.opmerking && <span className="block text-xs text-muted-foreground">{h.opmerking}</span>}
                            </td>
                            <td className="w-32 p-1">
                              <Input name={`hoev:${p.id}`} defaultValue={nl(h?.hoeveelheid)} inputMode="decimal" className="text-right" aria-label={`Hoeveelheid ${p.code}`} />
                            </td>
                            <td className="w-12 p-1">{p.eenheid}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              {r.project.type === "onderhoud" && (
                <div>
                  <h3 className="mb-2 font-medium">Uitgevoerde werkzaamheden (aantal keer)</h3>
                  <table className="w-full text-sm">
                    <tbody>
                      {(werkzaamheden.data ?? []).map((w) => (
                        <tr key={w.id} className={uitv.has(w.id) ? "border-b bg-secondary/40" : "border-b"}>
                          <td className="p-1 font-mono">{w.code}</td>
                          <td className="p-1">{w.omschrijving}</td>
                          <td className="w-28 p-1">
                            <Input name={`uitv:${w.id}`} defaultValue={nl(uitv.get(w.id)?.aantal_keer)} inputMode="decimal" className="text-right" aria-label={`Aantal keer ${w.code}`} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div>
                <h3 className="mb-2 font-medium">Notitie</h3>
                <Textarea name="notitie" defaultValue={r.notitie ?? ""} />
              </div>
            </fieldset>
          </ActieFormulier>
        </CardContent>
      </Card>

      {(r.registratie_materieel.length > 0 || r.registratie_materialen.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>Materieel en materiaal</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-1 text-sm">
            {r.registratie_materieel.map((m, i) => (
              <p key={`m${i}`}>
                {m.omschrijving}
                {m.uren && ` – ${formatAantal(Number(m.uren))} uur`}
              </p>
            ))}
            {r.registratie_materialen.map((m, i) => (
              <p key={`t${i}`}>
                {m.omschrijving} – {formatAantal(Number(m.hoeveelheid))} {m.eenheid}
              </p>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Foto&apos;s ({fotos.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {fotos.map((f) => (
              <li key={f.id} className="grid gap-1 text-sm">
                <a href={f.url ?? "#"} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.thumbUrl ?? ""} alt={f.bijschrift ?? "Foto"} loading="lazy" className="aspect-[4/3] w-full rounded object-cover" />
                </a>
                <span>{f.bijschrift}</span>
                <span className="text-xs text-muted-foreground">{formatDatumTijd(f.genomen_op)}</span>
                <ActieKnop actie={zetFotoZichtbaar.bind(null, f.id, !f.zichtbaar_opdrachtgever)} variant="ghost">
                  {f.zichtbaar_opdrachtgever ? "Verbergen voor opdrachtgever" : "Tonen aan opdrachtgever"}
                </ActieKnop>
              </li>
            ))}
            {fotos.length === 0 && <li className="text-muted-foreground">Geen foto&apos;s.</li>}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Geschiedenis</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y text-sm" data-testid="registratie-historie">
            {(audit.data ?? []).map((a) => (
              <li key={a.id} className="py-2">
                <span className="text-muted-foreground">{formatDatumTijd(a.tijdstip)}</span> · {a.gebruiker?.naam ?? "Systeem"} ·{" "}
                {a.actie === "INSERT" ? "toegevoegd" : a.actie === "DELETE" ? "verwijderd" : "gewijzigd"} {a.tabel.replace("registratie_", "")}
                {a.gewijzigde_velden?.length ? (
                  <span className="text-muted-foreground">
                    {" "}
                    ({a.gewijzigde_velden
                      .map((v) => `${v}: ${JSON.stringify((a.oud as Record<string, unknown>)?.[v])} → ${JSON.stringify((a.nieuw as Record<string, unknown>)?.[v])}`)
                      .join("; ")})
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
