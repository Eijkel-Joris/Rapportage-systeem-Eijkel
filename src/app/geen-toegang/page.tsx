import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UitlogKnop } from "@/components/uitlog-knop";

export const metadata: Metadata = { title: "Geen toegang" };

async function Uitleg({ searchParams }: { searchParams: PageProps<"/geen-toegang">["searchParams"] }) {
  const { reden } = await searchParams;
  return reden === "geen-account"
    ? "Je bent ingelogd, maar er is geen actief account aan dit e-mailadres gekoppeld. Neem contact op met kantoor."
    : "Je hebt geen rechten om deze pagina te bekijken.";
}

export default function GeenToegang({ searchParams }: PageProps<"/geen-toegang">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <ShieldX className="size-12 text-destructive" aria-hidden />
      <h1 className="text-2xl font-semibold">Geen toegang (403)</h1>
      <p className="max-w-md text-muted-foreground">
        <Suspense fallback="Je hebt geen rechten om deze pagina te bekijken.">
          <Uitleg searchParams={searchParams} />
        </Suspense>
      </p>
      <div className="flex gap-2">
        <Button asChild>
          <Link href="/">Naar mijn startpagina</Link>
        </Button>
        <UitlogKnop />
      </div>
    </main>
  );
}
