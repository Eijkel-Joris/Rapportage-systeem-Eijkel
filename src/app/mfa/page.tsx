import { Suspense } from "react";
import type { Metadata } from "next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Logo } from "@/components/logo";
import { UitlogKnop } from "@/components/uitlog-knop";
import { veiligVolgende } from "@/lib/rollen";
import { MfaFormulier } from "./mfa-formulier";

export const metadata: Metadata = { title: "Tweestapsverificatie" };

async function Formulier({ searchParams }: { searchParams: PageProps<"/mfa">["searchParams"] }) {
  const { volgende } = await searchParams;
  return <MfaFormulier volgende={veiligVolgende(typeof volgende === "string" ? volgende : null, "/beheer")} />;
}

export default function MfaPagina({ searchParams }: PageProps<"/mfa">) {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <Logo />
          <CardTitle className="mt-4 text-xl">
            <h1>Tweestapsverificatie</h1>
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Suspense fallback={<p className="text-muted-foreground">Laden…</p>}>
            <Formulier searchParams={searchParams} />
          </Suspense>
          <UitlogKnop />
        </CardContent>
      </Card>
    </main>
  );
}
