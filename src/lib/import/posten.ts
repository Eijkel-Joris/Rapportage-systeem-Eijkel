/** Posten importeren uit CSV/Excel: kolommen raden, getallen en eenheden normaliseren (unit-getest). */

export const IMPORT_VELDEN = {
  code: "Code",
  omschrijving: "Omschrijving",
  eenheid: "Eenheid",
  hoeveelheid: "Begrote hoeveelheid",
  prijs: "Eenheidsprijs",
  fase: "Fase",
  deelgebied: "Deelgebied",
} as const;
export type ImportVeld = keyof typeof IMPORT_VELDEN;
export type KolomKoppeling = Partial<Record<ImportVeld, number>>;

const KOLOM_HINTS: Record<ImportVeld, RegExp> = {
  code: /^(code|post|postnr|postnummer|nr|nummer|raw|bestekpost|art(ikel)?)\b/i,
  omschrijving: /(omschrijving|tekst|beschrijving|werkzaamheid|description)/i,
  eenheid: /^(eenh(eid)?|unit|eh)\b/i,
  hoeveelheid: /(hoeveelheid|aantal|hoev|qty|quantity|begroot)/i,
  prijs: /(eenheidsprijs|prijs|tarief|e\.?p\.?|€)/i,
  fase: /^(fase|hoofdstuk|onderdeel)/i,
  deelgebied: /(deelgebied|gebied|locatie|vak)/i,
};

/** Kolomindex per veld raden uit de koprij. */
export function raadKolommen(koppen: string[]): KolomKoppeling {
  const uit: KolomKoppeling = {};
  const gebruikt = new Set<number>();
  // Volgorde belangrijk: specifieke velden eerst (eenheidsprijs vóór eenheid).
  const volgorde: ImportVeld[] = ["prijs", "eenheid", "hoeveelheid", "omschrijving", "code", "deelgebied", "fase"];
  for (const veld of volgorde) {
    const i = koppen.findIndex((k, idx) => !gebruikt.has(idx) && KOLOM_HINTS[veld].test(String(k ?? "").trim()));
    if (i >= 0) {
      uit[veld] = i;
      gebruikt.add(i);
    }
  }
  return uit;
}

/** "1.234,56", "1234.56", "1 234,5", "€ 38,75" → getal. */
export function parseGetal(waarde: unknown): number | null {
  if (typeof waarde === "number") return Number.isFinite(waarde) ? waarde : null;
  if (waarde === null || waarde === undefined) return null;
  let s = String(waarde).trim().replace(/[€\s ]/g, "");
  if (s === "" || s === "-") return null;
  const komma = s.lastIndexOf(",");
  const punt = s.lastIndexOf(".");
  if (komma > -1 && punt > -1) {
    // Laatste scheidingsteken is het decimaalteken.
    s = komma > punt ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (komma > -1) {
    s = s.replace(",", ".");
  } else if (punt > -1 && /^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, ""); // 1.234 = duizendtal
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

const EENHEID_ALIASSEN: Record<string, string> = {
  m2: "m2", "m²": "m2", m2s: "m2", vierkantemeter: "m2", vk: "m2",
  m1: "m1", "m¹": "m1", m: "m1", mtr: "m1", meter: "m1", strm: "m1", "str.m": "m1",
  m3: "m3", "m³": "m3", kuub: "m3",
  st: "st", "st.": "st", stk: "st", stuk: "st", stuks: "st", pcs: "st", "#": "st",
  uur: "uur", u: "uur", hr: "uur", uren: "uur",
  ton: "ton", t: "ton",
  kg: "kg",
  keer: "keer", x: "keer", maal: "keer",
  post: "post", ps: "post", "p.p.": "post", pp: "post", ls: "post", stelpost: "post",
};

export function normaliseerEenheid(waarde: unknown): string | null {
  if (waarde === null || waarde === undefined) return null;
  const s = String(waarde).trim().toLowerCase().replace(/\s/g, "");
  return EENHEID_ALIASSEN[s] ?? null;
}

export interface ImportPost {
  code: string;
  omschrijving: string;
  eenheid: string;
  begrote_hoeveelheid: number;
  eenheidsprijs: number | null;
  fase: string | null;
  deelgebied: string | null;
}

export interface ImportResultaat {
  posten: ImportPost[];
  fouten: { rij: number; melding: string }[];
  overgeslagen: number;
}

/** Rijen (zonder koprij) omzetten naar posten. Rijnummers in meldingen zijn 1-based incl. koprij. */
export function rijenNaarPosten(rijen: unknown[][], k: KolomKoppeling, koprijen = 1): ImportResultaat {
  const posten: ImportPost[] = [];
  const fouten: ImportResultaat["fouten"] = [];
  const codes = new Set<string>();
  let overgeslagen = 0;
  const cel = (rij: unknown[], veld: ImportVeld) => (k[veld] === undefined ? undefined : rij[k[veld]!]);
  const tekst = (v: unknown) => (v === null || v === undefined ? "" : String(v).trim());

  rijen.forEach((rij, i) => {
    const nr = i + 1 + koprijen;
    const code = tekst(cel(rij, "code"));
    const omschrijving = tekst(cel(rij, "omschrijving"));
    if (!code && !omschrijving) {
      overgeslagen++;
      return;
    }
    // Hoofdstukregels (code, geen eenheid/hoeveelheid) overslaan.
    const ruweEenheid = cel(rij, "eenheid");
    const ruweHoev = cel(rij, "hoeveelheid");
    if (tekst(ruweEenheid) === "" && tekst(ruweHoev) === "") {
      overgeslagen++;
      return;
    }
    if (!code) return void fouten.push({ rij: nr, melding: "Code ontbreekt" });
    if (!omschrijving) return void fouten.push({ rij: nr, melding: `Omschrijving ontbreekt (post ${code})` });
    if (codes.has(code)) return void fouten.push({ rij: nr, melding: `Code ${code} komt dubbel voor` });
    const eenheid = normaliseerEenheid(ruweEenheid);
    if (!eenheid) return void fouten.push({ rij: nr, melding: `Onbekende eenheid "${tekst(ruweEenheid)}" (post ${code})` });
    const hoeveelheid = parseGetal(ruweHoev) ?? 0;
    if (hoeveelheid < 0) return void fouten.push({ rij: nr, melding: `Negatieve hoeveelheid (post ${code})` });
    const prijsRuw = cel(rij, "prijs");
    const prijs = tekst(prijsRuw) === "" ? null : parseGetal(prijsRuw);
    if (prijs !== null && prijs < 0) return void fouten.push({ rij: nr, melding: `Negatieve prijs (post ${code})` });
    codes.add(code);
    posten.push({
      code,
      omschrijving,
      eenheid,
      begrote_hoeveelheid: hoeveelheid,
      eenheidsprijs: prijs,
      fase: tekst(cel(rij, "fase")) || null,
      deelgebied: tekst(cel(rij, "deelgebied")) || null,
    });
  });
  return { posten, fouten, overgeslagen };
}
