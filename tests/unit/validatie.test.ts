import { describe, expect, it } from "vitest";
import { gebruikerSchema, organisatieSchema, projectSchema, volgendProjectnummer } from "@/lib/validatie/beheer";

describe("volgendProjectnummer", () => {
  it("telt door binnen het jaar", () => {
    expect(volgendProjectnummer(["2026-014", "2026-021", "2025-031", "2026-O03"], 2026)).toBe("2026-022");
  });
  it("begint bij 001 in een nieuw jaar", () => {
    expect(volgendProjectnummer(["2026-014"], 2027)).toBe("2027-001");
  });
});

describe("projectSchema", () => {
  const basis = { nummer: "2026-001", naam: "Test", type: "aanleg" };
  it("leest Nederlandse bedragen", () => {
    const r = projectSchema.parse({ ...basis, budget_totaal: "186.500,50" });
    expect(r.budget_totaal).toBe(186500.5);
  });
  it("weigert einddatum vóór startdatum", () => {
    const r = projectSchema.safeParse({ ...basis, startdatum: "2026-05-01", einddatum: "2026-04-01" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe("De einddatum ligt vóór de startdatum");
  });
  it("zet lege velden om naar null en vinkjes naar booleans", () => {
    const r = projectSchema.parse({ ...basis, adres: "", opdrachtgever_id: "", portaal_toon_uren: "on" });
    expect(r.adres).toBeNull();
    expect(r.opdrachtgever_id).toBeNull();
    expect(r.portaal_toon_uren).toBe(true);
    expect(r.portaal_toon_prijzen).toBe(false);
  });
});

describe("gebruikerSchema", () => {
  it("eist een organisatie voor opdrachtgevers", () => {
    const r = gebruikerSchema.safeParse({ naam: "Petra", email: "p@x.nl", rol: "opdrachtgever", organisatie_id: "" });
    expect(r.success).toBe(false);
  });
  it("normaliseert e-mail", () => {
    const r = gebruikerSchema.parse({ naam: "Sander", email: "  Sander@Eijkelboom.NL ", rol: "hovenier" });
    expect(r.email).toBe("sander@eijkelboom.nl");
  });
});

describe("organisatieSchema", () => {
  it("normaliseert postcodes", () => {
    expect(organisatieSchema.parse({ naam: "Gemeente", postcode: "3941zx" }).postcode).toBe("3941 ZX");
  });
  it("controleert KvK-nummers", () => {
    expect(organisatieSchema.safeParse({ naam: "Gemeente", kvk_nummer: "123" }).success).toBe(false);
  });
});
