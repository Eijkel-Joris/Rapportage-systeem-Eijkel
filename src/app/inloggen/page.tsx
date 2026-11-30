import { Suspense } from "react";
import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Logo } from "@/components/logo";
import { InlogFormulier } from "./inlog-formulier";

export const metadata: Metadata = { title: "Inloggen" };

async function Inhoud({ searchParams }: { searchParams: PageProps<"/inloggen">["searchParams"] }) {
  const { volgende, fout } = await searchParams;
  return (
    <>
      {fout === "link" && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-900">
          Deze inloglink is ongeldig of verlopen. Vraag een nieuwe aan.
        </p>
      )}
      <InlogFormulier volgende={typeof volgende === "string" ? volgende : undefined} />
    </>
  );
}

export default function InloggenPagina({ searchParams }: PageProps<"/inloggen">) {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <Logo />
          <CardTitle className="mt-4 text-xl">
            <h1>Inloggen</h1>
          </CardTitle>
          <CardDescription>Vul je e-mailadres in om een inloglink te ontvangen.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Suspense fallback={<div className="h-40" />}>
            <Inhoud searchParams={searchParams} />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}
