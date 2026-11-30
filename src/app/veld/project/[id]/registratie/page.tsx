import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { vereisRol } from "@/lib/auth";
import { RegistratieFormulier } from "@/components/veld/registratie-formulier";

export const metadata: Metadata = { title: "Registratie" };

export default async function RegistratiePagina({ params }: PageProps<"/veld/project/[id]/registratie">) {
  const { id } = await params;
  const ik = await vereisRol("hovenier");
  return (
    <>
      <Link href={`/veld/project/${id}`} className="mb-2 inline-flex min-h-11 items-center gap-1 text-sm underline">
        <ArrowLeft className="size-4" aria-hidden /> Terug naar project
      </Link>
      <RegistratieFormulier projectId={id} gebruikerId={ik.id} />
    </>
  );
}
