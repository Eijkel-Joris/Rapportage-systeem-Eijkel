import { z } from "zod";
import { ROLLEN } from "@/lib/rollen";
import { emailSchema } from "./auth";

const optioneleTekst = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional();

const optioneleDatum = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .pipe(z.iso.date({ message: "Ongeldige datum" }).nullable())
  .optional();

const optioneleUuid = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .pipe(z.uuid().nullable())
  .optional();

/** Checkbox uit FormData: ontbreekt als hij uit staat. */
const vinkje = z
  .string()
  .nullish()
  .transform((v) => v === "on" || v === "true");

export const gebruikerSchema = z
  .object({
    naam: z.string().trim().min(2, "Vul een naam in"),
    email: emailSchema,
    telefoon: optioneleTekst,
    rol: z.enum(ROLLEN, { message: "Kies een rol" }),
    organisatie_id: optioneleUuid,
    stuur_uitnodiging: vinkje,
  })
  .refine((g) => g.rol !== "opdrachtgever" || g.organisatie_id, {
    message: "Kies de organisatie van de opdrachtgever",
    path: ["organisatie_id"],
  });

export const gebruikerWijzigenSchema = z.object({
  naam: z.string().trim().min(2, "Vul een naam in"),
  email: emailSchema,
  telefoon: optioneleTekst,
});

export const organisatieSchema = z.object({
  naam: z.string().trim().min(2, "Vul een naam in"),
  kvk_nummer: optioneleTekst.pipe(
    z.string().regex(/^\d{8}$/, "Een KvK-nummer heeft 8 cijfers").nullable().optional(),
  ),
  adres: optioneleTekst,
  postcode: optioneleTekst.pipe(
    z
      .string()
      .regex(/^\d{4}\s?[A-Za-z]{2}$/, "Ongeldige postcode (bijv. 3941 AB)")
      .transform((p) => p.replace(/\s/, " ").toUpperCase().replace(/^(\d{4})([A-Z]{2})$/, "$1 $2"))
      .nullable()
      .optional(),
  ),
  plaats: optioneleTekst,
  telefoon: optioneleTekst,
  email: optioneleTekst.pipe(z.email("Ongeldig e-mailadres").nullable().optional()),
});

export const contactpersoonSchema = z.object({
  organisatie_id: z.uuid(),
  naam: z.string().trim().min(2, "Vul een naam in"),
  functie: optioneleTekst,
  email: emailSchema,
  telefoon: optioneleTekst,
  ontvangt_rapporten: vinkje,
});

export const PROJECT_STATUSSEN = ["voorbereiding", "in_uitvoering", "opgeleverd", "in_onderhoud", "afgesloten"] as const;
export const PROJECT_STATUS_LABEL: Record<(typeof PROJECT_STATUSSEN)[number], string> = {
  voorbereiding: "Voorbereiding",
  in_uitvoering: "In uitvoering",
  opgeleverd: "Opgeleverd",
  in_onderhoud: "In onderhoud",
  afgesloten: "Afgesloten",
};

export const projectSchema = z
  .object({
    nummer: z.string().trim().min(1, "Vul een projectnummer in").max(30),
    naam: z.string().trim().min(2, "Vul een projectnaam in"),
    type: z.enum(["aanleg", "onderhoud"], { message: "Kies aanleg of onderhoud" }),
    status: z.enum(PROJECT_STATUSSEN).default("voorbereiding"),
    opdrachtgever_id: optioneleUuid,
    projectleider_id: optioneleUuid,
    adres: optioneleTekst,
    postcode: optioneleTekst,
    plaats: optioneleTekst,
    startdatum: optioneleDatum,
    einddatum: optioneleDatum,
    omschrijving: optioneleTekst,
    portaal_zichtbaar: vinkje,
    portaal_toon_uren: vinkje,
    portaal_toon_prijzen: vinkje,
    portaal_toon_kaart: vinkje,
    interne_notities: optioneleTekst,
    budget_totaal: z
      .string()
      .trim()
      .transform((v) => (v === "" ? null : Number(v.replace(/\./g, "").replace(",", "."))))
      .pipe(z.number({ message: "Ongeldig bedrag" }).nonnegative("Budget kan niet negatief zijn").nullable())
      .optional(),
  })
  .refine((p) => !p.startdatum || !p.einddatum || p.einddatum >= p.startdatum, {
    message: "De einddatum ligt vóór de startdatum",
    path: ["einddatum"],
  });

/** FormData → plain object (laatste waarde per sleutel). */
export function formObject(formData: FormData): Record<string, string> {
  const uit: Record<string, string> = {};
  formData.forEach((waarde, sleutel) => {
    if (typeof waarde === "string") uit[sleutel] = waarde;
  });
  return uit;
}

/** Stelt het volgende projectnummer voor in formaat JJJJ-NNN. */
export function volgendProjectnummer(bestaand: string[], jaar = new Date().getFullYear()): string {
  const prefix = `${jaar}-`;
  const hoogste = bestaand
    .filter((n) => n.startsWith(prefix))
    .map((n) => Number.parseInt(n.slice(prefix.length), 10))
    .filter(Number.isFinite)
    .reduce((max, n) => Math.max(max, n), 0);
  return `${prefix}${String(hoogste + 1).padStart(3, "0")}`;
}
