import { vereisRol } from "@/lib/auth";
import type { Rol } from "@/lib/rollen";

/**
 * Rolcontrole tegen de database. Altijd binnen <Suspense> gebruiken (Cache Components):
 * cookies zijn request-time data. De proxy en RLS zijn de primaire bewaking; dit is het vangnet.
 */
export async function Bewaakt({ rol, children }: { rol: Rol; children: React.ReactNode }) {
  await vereisRol(rol);
  return <>{children}</>;
}

export async function GebruikerNaam({ rol, metEmail = false }: { rol: Rol; metEmail?: boolean }) {
  const g = await vereisRol(rol);
  return (
    <>
      <span className="block truncate font-medium">{g.naam}</span>
      {metEmail && <span className="block truncate text-muted-foreground">{g.email}</span>}
    </>
  );
}

export function Laden() {
  return (
    <div className="grid gap-4" aria-busy="true" aria-label="Laden">
      <div className="h-8 w-1/3 animate-pulse rounded bg-muted" />
      <div className="h-32 animate-pulse rounded-xl bg-muted" />
      <div className="h-32 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}
