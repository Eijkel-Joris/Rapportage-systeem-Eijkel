/**
 * Pure routeringsregels per rol. Gebruikt door src/proxy.ts en unit-getest.
 * Let op: dit is gebruiksgemak; de echte autorisatie zit in RLS.
 */
export const ROLLEN = ["beheerder", "hovenier", "opdrachtgever"] as const;
export type Rol = (typeof ROLLEN)[number];

export const INGANG: Record<Rol, string> = {
  beheerder: "/beheer",
  hovenier: "/veld",
  opdrachtgever: "/portaal",
};

export const ROL_LABEL: Record<Rol, string> = {
  beheerder: "Beheerder",
  hovenier: "Hovenier",
  opdrachtgever: "Opdrachtgever",
};

const PUBLIEKE_PADEN = ["/inloggen", "/auth", "/geen-toegang", "/deel", "/api/cron", "/offline"];

export type RouteBesluit =
  | { soort: "door" }
  | { soort: "redirect"; naar: string }
  | { soort: "verboden" };

export interface RouteInvoer {
  pad: string;
  ingelogd: boolean;
  rol: Rol | null;
  /** Authenticator assurance level uit de JWT: aal1 = alleen magic link, aal2 = met TOTP. */
  aal: "aal1" | "aal2" | null;
}

function begintMet(pad: string, prefix: string) {
  return pad === prefix || pad.startsWith(prefix + "/");
}

export function isRol(waarde: unknown): waarde is Rol {
  return typeof waarde === "string" && (ROLLEN as readonly string[]).includes(waarde);
}

export function ingangVoorPad(pad: string): Rol | null {
  for (const rol of ROLLEN) if (begintMet(pad, INGANG[rol])) return rol;
  return null;
}

export function beslisRoute({ pad, ingelogd, rol, aal }: RouteInvoer): RouteBesluit {
  if (PUBLIEKE_PADEN.some((p) => begintMet(pad, p))) {
    if (pad === "/inloggen" && ingelogd && rol) return { soort: "redirect", naar: INGANG[rol] };
    return { soort: "door" };
  }

  if (!ingelogd) {
    if (pad === "/") return { soort: "redirect", naar: "/inloggen" };
    return { soort: "redirect", naar: `/inloggen?volgende=${encodeURIComponent(pad)}` };
  }

  // Ingelogd, maar geen (actief) account in gebruikers.
  if (!rol) return { soort: "redirect", naar: "/geen-toegang?reden=geen-account" };

  if (pad === "/") return { soort: "redirect", naar: INGANG[rol] };

  if (begintMet(pad, "/mfa")) {
    return rol === "beheerder" ? { soort: "door" } : { soort: "verboden" };
  }

  const ingang = ingangVoorPad(pad);
  if (ingang === null) return { soort: "door" };
  if (ingang !== rol) return { soort: "verboden" };
  if (rol === "beheerder" && aal !== "aal2") {
    return { soort: "redirect", naar: `/mfa?volgende=${encodeURIComponent(pad)}` };
  }
  return { soort: "door" };
}

/** Alleen interne, relatieve paden toestaan als vervolg na inloggen (geen open redirect). */
export function veiligVolgende(volgende: string | null | undefined, standaard = "/"): string {
  if (!volgende || !volgende.startsWith("/") || volgende.startsWith("//") || volgende.includes("\\")) return standaard;
  return volgende;
}
