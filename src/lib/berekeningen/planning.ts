/** Onderhoudsplanning: hoeveel keer is een werkzaamheid gepland in een periode (pure functies, unit-getest). */

export interface Frequentie {
  frequentie_per_jaar: number;
  /** Maanden (1–12) waarin het werk wordt uitgevoerd; de jaarfrequentie wordt hier gelijk over verdeeld. */
  maanden: number[];
}

function dagenInMaand(jaar: number, maand0: number) {
  return new Date(Date.UTC(jaar, maand0 + 1, 0)).getUTCDate();
}

/** Planning per kalendermaand (index 1–12) voor één jaar. */
export function planningPerMaand(w: Frequentie): Record<number, number> {
  const maanden = [...new Set(w.maanden)].filter((m) => m >= 1 && m <= 12);
  const perMaand = maanden.length ? w.frequentie_per_jaar / maanden.length : 0;
  const uit: Record<number, number> = {};
  for (let m = 1; m <= 12; m++) uit[m] = maanden.includes(m) ? perMaand : 0;
  return uit;
}

/**
 * Gepland aantal keer in [van, tot] (beide inclusief, datums als JJJJ-MM-DD).
 * Gedeeltelijke maanden tellen naar rato van het aantal dagen.
 */
export function geplandAantal(w: Frequentie, van: string, tot: string): number {
  const perMaand = planningPerMaand(w);
  const start = new Date(`${van}T00:00:00Z`);
  const eind = new Date(`${tot}T00:00:00Z`);
  if (eind < start) return 0;
  let totaal = 0;
  let cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  while (cursor <= eind) {
    const jaar = cursor.getUTCFullYear();
    const maand0 = cursor.getUTCMonth();
    const dagen = dagenInMaand(jaar, maand0);
    const maandStart = new Date(Date.UTC(jaar, maand0, 1));
    const maandEind = new Date(Date.UTC(jaar, maand0, dagen));
    const a = start > maandStart ? start : maandStart;
    const b = eind < maandEind ? eind : maandEind;
    const gedekt = Math.round((b.getTime() - a.getTime()) / 86_400_000) + 1;
    totaal += perMaand[maand0 + 1] * (gedekt / dagen);
    cursor = new Date(Date.UTC(jaar, maand0 + 1, 1));
  }
  return Math.round(totaal * 100) / 100;
}

export type PlanningStatus = "op_schema" | "achter" | "voor" | "niet_gepland";

/** Achterstand als er meer dan één keer (of 10 % bij hoge frequenties) minder is uitgevoerd dan gepland. */
export function planningStatus(gepland: number, uitgevoerd: number): PlanningStatus {
  if (gepland <= 0) return uitgevoerd > 0 ? "voor" : "niet_gepland";
  const marge = Math.max(1, gepland * 0.1);
  if (uitgevoerd < gepland - marge) return "achter";
  if (uitgevoerd > gepland + marge) return "voor";
  return "op_schema";
}

export const MAAND_KORT = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];

/** Compacte weergave van een maandenlijst, bijv. "mrt–okt" of "apr, jun, sep". */
export function maandenTekst(maanden: number[]): string {
  const m = [...new Set(maanden)].sort((a, b) => a - b);
  if (m.length === 12) return "hele jaar";
  if (m.length === 0) return "–";
  const aaneengesloten = m.every((v, i) => i === 0 || v === m[i - 1] + 1);
  if (aaneengesloten && m.length > 2) return `${MAAND_KORT[m[0] - 1]}–${MAAND_KORT[m[m.length - 1] - 1]}`;
  return m.map((v) => MAAND_KORT[v - 1]).join(", ");
}
