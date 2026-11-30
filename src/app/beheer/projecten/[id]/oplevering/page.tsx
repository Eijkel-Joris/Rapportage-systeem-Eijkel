import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ActieFormulier, ActieKnop } from "@/components/actie-formulier";
import { OPLEVERPUNT_STATUS_LABEL } from "@/lib/labels";
import { formatDatumTijd } from "@/lib/utils";
import { metSignedUrls } from "@/lib/fotos";
import { bewaarOpleverpunt, zetOpleverpuntStatusBeheer } from "../domein-acties";

export default async function OpleveringPagina({ params }: PageProps<"/beheer/projecten/[id]/oplevering">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("opleverpunten").select("*, fotos(id, pad, thumb_pad)").eq("project_id", id).order("nummer");
  const punten = await Promise.all((data ?? []).map(async (p) => ({ ...p, fotos: await metSignedUrls(supabase, p.fotos) })));
  const open = punten.filter((p) => p.status !== "gereed").length;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Opleverpunten / restpunten</CardTitle>
        <p className="text-sm text-muted-foreground">{open} open van {punten.length}</p>
      </CardHeader>
      <CardContent className="grid gap-4">
        <ul className="divide-y">
          {punten.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <span>
                <strong>{p.nummer}.</strong> {p.omschrijving}
                {p.locatie_omschrijving && <span className="text-muted-foreground"> – {p.locatie_omschrijving}</span>}
                {p.gereed_op && <span className="block text-xs text-muted-foreground">Gereed {formatDatumTijd(p.gereed_op)}</span>}
              </span>
              <span className="flex items-center gap-2">
                {p.fotos.map((f) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={f.id} src={f.thumbUrl ?? ""} alt="" className="size-10 rounded object-cover" />
                ))}
                <Badge variant={p.status === "gereed" ? "default" : "waarschuwing"}>{OPLEVERPUNT_STATUS_LABEL[p.status]}</Badge>
                {p.status !== "gereed" ? (
                  <ActieKnop actie={zetOpleverpuntStatusBeheer.bind(null, id, p.id, "gereed")}>Gereed</ActieKnop>
                ) : (
                  <ActieKnop actie={zetOpleverpuntStatusBeheer.bind(null, id, p.id, "open")} variant="ghost">Heropenen</ActieKnop>
                )}
              </span>
            </li>
          ))}
        </ul>
        <ActieFormulier actie={bewaarOpleverpunt.bind(null, id)} knop="Opleverpunt toevoegen" resetBijSucces>
          <div className="grid gap-2 md:grid-cols-2">
            <Input name="omschrijving" placeholder="Omschrijving" aria-label="Omschrijving opleverpunt" required />
            <Input name="locatie_omschrijving" placeholder="Locatie, bijv. bij bank 3" aria-label="Locatie" />
          </div>
        </ActieFormulier>
      </CardContent>
    </Card>
  );
}
