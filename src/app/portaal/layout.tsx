import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { vereisRol } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { UitlogKnop } from "@/components/uitlog-knop";
import { Bewaakt, Laden } from "@/components/bewaakt";

async function OrganisatieKop() {
  const g = await vereisRol("opdrachtgever");
  const supabase = await createClient();
  const { data: org } = await supabase.from("organisaties").select("naam").eq("id", g.organisatie_id).single();
  return (
    <>
      <span className="hidden text-sm text-muted-foreground sm:inline">Projectportaal · {org?.naam}</span>
    </>
  );
}

export default function PortaalLayout({ children }: LayoutProps<"/portaal">) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between p-4">
          <Link href="/portaal" className="flex items-center gap-3">
            <Logo klein />
            <Suspense fallback={null}>
              <OrganisatieKop />
            </Suspense>
          </Link>
          <UitlogKnop />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-8">
        <Suspense fallback={<Laden />}>
          <Bewaakt rol="opdrachtgever">{children}</Bewaakt>
        </Suspense>
      </main>
    </div>
  );
}
