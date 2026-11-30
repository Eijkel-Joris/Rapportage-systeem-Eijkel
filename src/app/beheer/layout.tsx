import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { UitlogKnop } from "@/components/uitlog-knop";
import { Bewaakt, GebruikerNaam, Laden } from "@/components/bewaakt";
import { BeheerNav } from "./beheer-nav";

export default function BeheerLayout({ children }: LayoutProps<"/beheer">) {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b bg-card md:w-60 md:border-r md:border-b-0">
        <div className="flex items-center justify-between p-4">
          <Link href="/beheer">
            <Logo klein />
          </Link>
          <span className="rounded bg-secondary px-2 py-0.5 text-xs">Beheer</span>
        </div>
        <BeheerNav />
        <div className="hidden border-t p-4 text-sm md:block">
          <Suspense fallback={<span className="block h-10" />}>
            <GebruikerNaam rol="beheerder" metEmail />
          </Suspense>
          <div className="mt-2 -ml-4">
            <UitlogKnop />
          </div>
        </div>
      </aside>
      <main className="flex-1 p-4 md:p-8">
        <Suspense fallback={<Laden />}>
          <Bewaakt rol="beheerder">{children}</Bewaakt>
        </Suspense>
      </main>
    </div>
  );
}
