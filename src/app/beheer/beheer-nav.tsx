"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { Building2, ClipboardCheck, FolderKanban, History, LayoutDashboard, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/beheer", label: "Dashboard", icoon: LayoutDashboard, exact: true },
  { href: "/beheer/projecten", label: "Projecten", icoon: FolderKanban },
  { href: "/beheer/registraties", label: "Registraties", icoon: ClipboardCheck },
  { href: "/beheer/opdrachtgevers", label: "Opdrachtgevers", icoon: Building2 },
  { href: "/beheer/gebruikers", label: "Gebruikers & licenties", icoon: Users },
  { href: "/beheer/audit", label: "Auditlog", icoon: History },
];

export function BeheerNav() {
  return (
    <Suspense fallback={<NavLijst pad="" />}>
      <ActieveNav />
    </Suspense>
  );
}

function ActieveNav() {
  return <NavLijst pad={usePathname()} />;
}

function NavLijst({ pad }: { pad: string }) {
  return (
    <nav className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col md:pb-4">
      {ITEMS.map(({ href, label, icoon: Icoon, exact }) => {
        const actief = exact ? pad === href : pad.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex min-h-11 items-center gap-2 rounded-md px-3 text-sm whitespace-nowrap hover:bg-accent",
              actief && "bg-accent font-medium",
            )}
          >
            <Icoon className="size-4" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
