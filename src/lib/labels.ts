export const REGISTRATIE_STATUS_LABEL = {
  concept: "Concept",
  ingediend: "Ingediend",
  goedgekeurd: "Goedgekeurd",
  vergrendeld: "Vergrendeld",
} as const;

export const REGISTRATIE_STATUS_STIJL = {
  concept: "outline",
  ingediend: "waarschuwing",
  goedgekeurd: "default",
  vergrendeld: "secondary",
} as const;

export const MMW_STATUS_LABEL = { aangevraagd: "Aangevraagd", akkoord: "Akkoord", afgewezen: "Afgewezen" } as const;
export const OPLEVERPUNT_STATUS_LABEL = { open: "Open", in_behandeling: "In behandeling", gereed: "Gereed" } as const;
export const BEELDKWALITEITEN = ["A+", "A", "B", "C", "D"] as const;

/** Hoger = beter. A+ = 5, D = 1. */
export function kwaliteitScore(k: (typeof BEELDKWALITEITEN)[number]) {
  return 5 - BEELDKWALITEITEN.indexOf(k);
}
