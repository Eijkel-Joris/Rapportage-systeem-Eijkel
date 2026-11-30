import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { PaginaKop } from "@/components/pagina-kop";
import { RegistratieTabel } from "@/components/beheer/registratie-tabel";
import { haalRegistraties } from "@/lib/registraties";
import { REGISTRATIE_STATUS_LABEL } from "@/lib/labels";

export const metadata: Metadata = { title: "Registraties" };

const FILTERS = { te_beoordelen: ["ingediend"], concept: ["concept"], goedgekeurd: ["goedgekeurd"], vergrendeld: ["vergrendeld"], alle: [] } as const;

export default async function RegistratiesPagina({ searchParams }: PageProps<"/beheer/registraties">) {
  const { filter: f } = await searchParams;
  const filter = (typeof f === "string" && f in FILTERS ? f : "te_beoordelen") as keyof typeof FILTERS;
  const supabase = await createClient();
  const rijen = await haalRegistraties(supabase, { status: [...FILTERS[filter]] });
  return (
    <>
      <PaginaKop titel="Registraties" omschrijving="Beoordelen, corrigeren en goedkeuren over alle projecten." />
      <div className="mb-4 flex flex-wrap gap-3 text-sm">
        {Object.keys(FILTERS).map((k) => (
          <Link key={k} href={`?filter=${k}`} className={filter === k ? "font-semibold underline" : "underline"}>
            {k === "te_beoordelen" ? "Te beoordelen" : k === "alle" ? "Alle" : REGISTRATIE_STATUS_LABEL[k as keyof typeof REGISTRATIE_STATUS_LABEL]}
          </Link>
        ))}
      </div>
      <Card>
        <CardContent>
          <RegistratieTabel rijen={rijen} />
        </CardContent>
      </Card>
    </>
  );
}
