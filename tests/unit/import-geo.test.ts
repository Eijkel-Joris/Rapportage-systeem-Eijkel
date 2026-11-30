import { describe, expect, it } from "vitest";
import { normaliseerEenheid, parseGetal, raadKolommen, rijenNaarPosten } from "@/lib/import/posten";
import { binnenRd, rdNaarWgs84, wgs84NaarRd } from "@/lib/geo/rd";

describe("posten-import", () => {
  it("leest getallen in NL- en EN-notatie", () => {
    expect(parseGetal("1.234,56")).toBe(1234.56);
    expect(parseGetal("1,234.56")).toBe(1234.56);
    expect(parseGetal("38,75")).toBe(38.75);
    expect(parseGetal("€ 1.240")).toBe(1240);
    expect(parseGetal("12.5")).toBe(12.5);
    expect(parseGetal(890)).toBe(890);
    expect(parseGetal("")).toBeNull();
    expect(parseGetal("abc")).toBeNull();
  });

  it("normaliseert eenheden", () => {
    expect(normaliseerEenheid("M²")).toBe("m2");
    expect(normaliseerEenheid("m")).toBe("m1");
    expect(normaliseerEenheid("Stuks")).toBe("st");
    expect(normaliseerEenheid("ps")).toBe("post");
    expect(normaliseerEenheid("furlong")).toBeNull();
  });

  it("raadt kolommen (eenheidsprijs niet verwarren met eenheid)", () => {
    const k = raadKolommen(["Postnr", "Omschrijving", "Hoeveelheid", "Eenheid", "Eenheidsprijs", "Fase"]);
    expect(k).toEqual({ code: 0, omschrijving: 1, hoeveelheid: 2, eenheid: 3, prijs: 4, fase: 5 });
  });

  it("zet rijen om, slaat hoofdstukken over en meldt fouten", () => {
    const k = { code: 0, omschrijving: 1, hoeveelheid: 2, eenheid: 3, prijs: 4 };
    const r = rijenNaarPosten(
      [
        ["22", "Grondwerk", "", "", ""],
        ["22.01", "Ontgraven cunet", "312", "m3", "14,20"],
        ["22.02", "Zand", "1.268,5", "M³", ""],
        ["22.01", "Dubbel", "1", "st", ""],
        ["22.03", "Vreemd", "1", "furlong", ""],
        ["", "", "", "", ""],
      ],
      k,
    );
    expect(r.posten).toEqual([
      { code: "22.01", omschrijving: "Ontgraven cunet", eenheid: "m3", begrote_hoeveelheid: 312, eenheidsprijs: 14.2, fase: null, deelgebied: null },
      { code: "22.02", omschrijving: "Zand", eenheid: "m3", begrote_hoeveelheid: 1268.5, eenheidsprijs: null, fase: null, deelgebied: null },
    ]);
    expect(r.fouten).toEqual([
      { rij: 5, melding: "Code 22.01 komt dubbel voor" },
      { rij: 6, melding: 'Onbekende eenheid "furlong" (post 22.03)' },
    ]);
    expect(r.overgeslagen).toBe(2);
  });
});

describe("RD-conversie", () => {
  it("rekent de Onze-Lieve-Vrouwetoren in Amersfoort (RD-oorsprong) om", () => {
    const [x, y] = wgs84NaarRd(52.15517440, 5.38720621);
    expect(x).toBeCloseTo(155000, -0.5); // binnen ~2 m
    expect(y).toBeCloseTo(463000, -0.5);
  });

  it("is omkeerbaar", () => {
    const { lat, lon } = rdNaarWgs84(152430, 449870);
    const [x, y] = wgs84NaarRd(lat, lon);
    expect(Math.abs(x - 152430)).toBeLessThan(0.01);
    expect(Math.abs(y - 449870)).toBeLessThan(0.01);
  });

  it("herkent RD-bereik", () => {
    expect(binnenRd(152430, 449870)).toBe(true);
    expect(binnenRd(5.38, 52.15)).toBe(false);
  });
});
