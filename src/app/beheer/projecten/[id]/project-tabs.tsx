"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

function Tabs({ id, type, teBeoordelen, pad }: { id: string; type: "aanleg" | "onderhoud"; teBeoordelen: number; pad: string }) {
  const basis = `/beheer/projecten/${id}`;
  const tabs = [
    { href: basis, label: "Gegevens" },
    type === "aanleg" ? { href: `${basis}/posten`, label: "Posten & voortgang" } : { href: `${basis}/onderhoud`, label: "Gebieden & werkzaamheden" },
    { href: `${basis}/registraties`, label: "Registraties", badge: teBeoordelen },
    ...(type === "aanleg"
      ? [
          { href: `${basis}/meerminderwerk`, label: "Meer-/minderwerk" },
          { href: `${basis}/oplevering`, label: "Oplevering" },
        ]
      : [{ href: `${basis}/inspecties`, label: "Inspecties" }]),
  ];
  return (
    <nav className="mb-6 flex gap-1 overflow-x-auto border-b">
      {tabs.map((t) => {
        const actief = t.href === basis ? pad === basis : pad.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={cn(
              "-mb-px flex min-h-11 items-center gap-2 border-b-2 border-transparent px-3 text-sm whitespace-nowrap hover:text-primary",
              actief && "border-primary font-semibold text-primary",
            )}
          >
            {t.label}
            {"badge" in t && t.badge ? <span className="rounded-full bg-amber-200 px-2 text-xs text-amber-950">{t.badge}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}

function MetPad(props: { id: string; type: "aanleg" | "onderhoud"; teBeoordelen: number }) {
  return <Tabs {...props} pad={usePathname()} />;
}

export function ProjectTabs(props: { id: string; type: "aanleg" | "onderhoud"; teBeoordelen: number }) {
  return (
    <Suspense fallback={<Tabs {...props} pad="" />}>
      <MetPad {...props} />
    </Suspense>
  );
}
