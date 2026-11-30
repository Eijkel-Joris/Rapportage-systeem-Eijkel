import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { UitlogKnop } from "@/components/uitlog-knop";
import { Bewaakt, GebruikerNaam, Laden } from "@/components/bewaakt";

/** Veld-app: telefoon-first, grote knoppen, hoog contrast. */
export default function VeldLayout({ children }: LayoutProps<"/veld">) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-base">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-primary px-4 py-2 text-primary-foreground">
        <Link href="/veld" className="[&_*]:text-primary-foreground">
          <Logo klein />
        </Link>
        <div className="flex items-center gap-2 text-sm">
          <span className="max-w-32">
            <Suspense fallback={null}>
              <GebruikerNaam rol="hovenier" />
            </Suspense>
          </span>
          <div className="[&_button]:text-primary-foreground">
            <UitlogKnop compact />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-xl flex-1 p-4">
        <Suspense fallback={<Laden />}>
          <Bewaakt rol="hovenier">{children}</Bewaakt>
        </Suspense>
      </main>
    </div>
  );
}
