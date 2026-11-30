import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { ProjectTabs } from "./project-tabs";

async function Kop({ params }: { params: LayoutProps<"/beheer/projecten/[id]">["params"] }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: p } = await supabase
    .from("projecten")
    .select("id, nummer, naam, type, opdrachtgever:organisaties(naam), registraties(count)")
    .eq("id", id)
    .eq("registraties.status", "ingediend")
    .maybeSingle();
  if (!p) notFound();
  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">
            {p.nummer} · {p.naam}
          </h1>
          <p className="flex items-center gap-2 text-muted-foreground">
            <Badge variant={p.type === "aanleg" ? "default" : "secondary"}>{p.type === "aanleg" ? "Aanleg" : "Onderhoud"}</Badge>
            {p.opdrachtgever?.naam}
          </p>
        </div>
        <Link href="/beheer/projecten" className="text-sm underline">
          Terug naar projecten
        </Link>
      </div>
      <ProjectTabs id={p.id} type={p.type} teBeoordelen={p.registraties[0]?.count ?? 0} />
    </>
  );
}

export default function ProjectLayout({ children, params }: LayoutProps<"/beheer/projecten/[id]">) {
  return (
    <>
      <Suspense fallback={<div className="mb-4 h-24" />}>
        <Kop params={params} />
      </Suspense>
      {children}
    </>
  );
}
