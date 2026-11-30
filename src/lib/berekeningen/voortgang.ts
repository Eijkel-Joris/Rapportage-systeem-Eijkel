/** Voortgangsberekeningen aanleg (pure functies, unit-getest). */

export interface PostVoortgang {
  post_id: string;
  code: string;
  omschrijving: string;
  eenheid: string;
  fase: string | null;
  begrote_hoeveelheid: number;
  goedgekeurd: number;
  ingediend: number;
}

export const OVERSCHRIJDING_DREMPEL = 0.1; // 10 %

/** Percentage uitgevoerd t.o.v. begroot; null als er niets begroot is. */
export function percentage(uitgevoerd: number, begroot: number): number | null {
  if (!begroot || begroot <= 0) return null;
  return (uitgevoerd / begroot) * 100;
}

export type PostSignaal = "overschreden" | "gereed" | "bezig" | "niet_gestart" | "onbegroot";

export function postSignaal(uitgevoerd: number, begroot: number, drempel = OVERSCHRIJDING_DREMPEL): PostSignaal {
  if (!begroot || begroot <= 0) return uitgevoerd > 0 ? "onbegroot" : "niet_gestart";
  if (uitgevoerd > begroot * (1 + drempel)) return "overschreden";
  if (uitgevoerd >= begroot) return "gereed";
  if (uitgevoerd > 0) return "bezig";
  return "niet_gestart";
}

export interface FaseVoortgang {
  fase: string;
  aantalPosten: number;
  /** Gewogen naar begrote waarde als prijzen bekend zijn, anders gemiddelde van de (op 100 % afgetopte) postpercentages. */
  percentage: number;
  gewogen: boolean;
}

/**
 * Voortgang per fase. Hoeveelheden in verschillende eenheden zijn niet op te tellen; daarom wegen we met
 * de begrote waarde (hoeveelheid × eenheidsprijs) als die bekend is, en anders tellen alle posten even zwaar.
 */
export function voortgangPerFase(
  posten: Pick<PostVoortgang, "post_id" | "fase" | "begrote_hoeveelheid" | "goedgekeurd">[],
  prijzen?: Map<string, number>,
): FaseVoortgang[] {
  const groepen = new Map<string, typeof posten>();
  for (const p of posten) {
    const fase = p.fase?.trim() || "Overig";
    groepen.set(fase, [...(groepen.get(fase) ?? []), p]);
  }
  return [...groepen.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "nl", { numeric: true }))
    .map(([fase, lijst]) => {
      const begroot = lijst.filter((p) => p.begrote_hoeveelheid > 0);
      const gewogen = Boolean(prijzen) && begroot.every((p) => prijzen!.has(p.post_id));
      let pct = 0;
      if (begroot.length > 0) {
        if (gewogen) {
          const totaal = begroot.reduce((s, p) => s + p.begrote_hoeveelheid * prijzen!.get(p.post_id)!, 0);
          const klaar = begroot.reduce(
            (s, p) => s + Math.min(p.goedgekeurd, p.begrote_hoeveelheid) * prijzen!.get(p.post_id)!,
            0,
          );
          pct = totaal > 0 ? (klaar / totaal) * 100 : 0;
        } else {
          pct = begroot.reduce((s, p) => s + Math.min(1, p.goedgekeurd / p.begrote_hoeveelheid), 0) / begroot.length * 100;
        }
      }
      return { fase, aantalPosten: lijst.length, percentage: pct, gewogen };
    });
}

/** Nederlandse getalnotatie met vaste decimalen. */
export function formatAantal(waarde: number | null | undefined, decimalen = 2): string {
  if (waarde === null || waarde === undefined || Number.isNaN(waarde)) return "–";
  return waarde.toLocaleString("nl-NL", { minimumFractionDigits: 0, maximumFractionDigits: decimalen });
}

export function formatProcent(waarde: number | null): string {
  if (waarde === null) return "–";
  return `${Math.round(waarde)}%`;
}

export function formatBedrag(waarde: number | null | undefined): string {
  if (waarde === null || waarde === undefined) return "–";
  return waarde.toLocaleString("nl-NL", { style: "currency", currency: "EUR" });
}
