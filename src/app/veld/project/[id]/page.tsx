import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export default async function VeldProject({ params }: PageProps<"/veld/project/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: p } = await supabase
    .from("projecten")
    .select("id, nummer, naam, adres, plaats, omschrijving, aanleg_posten(id, code, omschrijving, eenheid, begrote_hoeveelheid)")
    .eq("id", id)
    .maybeSingle();
  if (!p) notFound();

  return (
    <>
      <Link href="/veld" className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm underline">
        <ArrowLeft className="size-4" aria-hidden /> Mijn projecten
      </Link>
      <p className="font-mono text-sm text-muted-foreground">{p.nummer}</p>
      <h1 className="text-2xl font-semibold">{p.naam}</h1>
      {p.omschrijving && <p className="mt-2">{p.omschrijving}</p>}
      <p className="mt-4 rounded-lg bg-secondary p-4 text-sm">
        Registraties (uren, hoeveelheden, foto&apos;s) komen in fase 2 beschikbaar.
      </p>
      {p.aanleg_posten.length > 0 && (
        <>
          <h2 className="mt-6 mb-2 font-semibold">Posten</h2>
          <ul className="divide-y rounded-lg border bg-card text-sm">
            {p.aanleg_posten.map((post) => (
              <li key={post.id} className="flex justify-between gap-2 p-3">
                <span>
                  <span className="font-mono text-muted-foreground">{post.code}</span> {post.omschrijving}
                </span>
                <span className="whitespace-nowrap">
                  {Number(post.begrote_hoeveelheid).toLocaleString("nl-NL")} {post.eenheid}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
