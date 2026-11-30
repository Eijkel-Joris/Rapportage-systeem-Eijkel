import { describe, expect, it } from "vitest";
import { percentage, postSignaal, voortgangPerFase } from "@/lib/berekeningen/voortgang";
import { geplandAantal, maandenTekst, planningPerMaand, planningStatus } from "@/lib/berekeningen/planning";

describe("voortgang aanleg", () => {
  it("berekent percentage en geeft null bij niets begroot", () => {
    expect(percentage(45, 90)).toBe(50);
    expect(percentage(5, 0)).toBeNull();
  });

  it("signaleert overschrijding boven 10 %", () => {
    expect(postSignaal(110, 100)).toBe("gereed");
    expect(postSignaal(110.01, 100)).toBe("overschreden");
    expect(postSignaal(50, 100)).toBe("bezig");
    expect(postSignaal(0, 100)).toBe("niet_gestart");
    expect(postSignaal(3, 0)).toBe("onbegroot");
  });

  const posten = [
    { post_id: "a", fase: "1 Sloop", begrote_hoeveelheid: 100, goedgekeurd: 100 },
    { post_id: "b", fase: "1 Sloop", begrote_hoeveelheid: 10, goedgekeurd: 0 },
    { post_id: "c", fase: "2 Grond", begrote_hoeveelheid: 50, goedgekeurd: 80 },
    { post_id: "d", fase: null, begrote_hoeveelheid: 0, goedgekeurd: 2 },
  ];

  it("middelt per fase zonder prijzen en topt af op 100 %", () => {
    const r = voortgangPerFase(posten);
    expect(r.map((f) => f.fase)).toEqual(["1 Sloop", "2 Grond", "Overig"]);
    expect(r[0].percentage).toBe(50);
    expect(r[1].percentage).toBe(100);
    expect(r[2].percentage).toBe(0);
    expect(r[0].gewogen).toBe(false);
  });

  it("weegt met begrote waarde als prijzen bekend zijn", () => {
    const prijzen = new Map([["a", 1], ["b", 90], ["c", 10]]);
    const sloop = voortgangPerFase(posten, prijzen)[0];
    // a: 100×1 = 100 klaar; b: 10×90 = 900 open → 100 / 1000
    expect(sloop.percentage).toBeCloseTo(10);
    expect(sloop.gewogen).toBe(true);
  });
});

describe("planning onderhoud", () => {
  const maaien = { frequentie_per_jaar: 20, maanden: [3, 4, 5, 6, 7, 8, 9, 10] };

  it("verdeelt de jaarfrequentie gelijk over de maanden", () => {
    const p = planningPerMaand(maaien);
    expect(p[3]).toBe(2.5);
    expect(p[1]).toBe(0);
    expect(Object.values(p).reduce((a, b) => a + b, 0)).toBe(20);
  });

  it("telt een heel jaar en losse maanden", () => {
    expect(geplandAantal(maaien, "2026-01-01", "2026-12-31")).toBe(20);
    expect(geplandAantal(maaien, "2026-04-01", "2026-04-30")).toBe(2.5);
    expect(geplandAantal(maaien, "2026-11-01", "2027-02-28")).toBe(0);
  });

  it("rekent gedeeltelijke maanden naar rato", () => {
    // 1–15 juni = 15/30 van 2,5
    expect(geplandAantal(maaien, "2026-06-01", "2026-06-15")).toBe(1.25);
  });

  it("over de jaargrens heen", () => {
    const snoei = { frequentie_per_jaar: 1, maanden: [12, 1, 2] };
    expect(geplandAantal(snoei, "2026-12-01", "2027-02-28")).toBe(1);
  });

  it("kan een cyclus van eens per 2 jaar aan", () => {
    expect(geplandAantal({ frequentie_per_jaar: 0.5, maanden: [11] }, "2026-01-01", "2027-12-31")).toBe(1);
  });

  it("bepaalt de status met marge", () => {
    expect(planningStatus(10, 8.5)).toBe("achter");
    expect(planningStatus(10, 9.2)).toBe("op_schema");
    expect(planningStatus(2, 1)).toBe("op_schema");
    expect(planningStatus(2, 0.5)).toBe("achter");
    expect(planningStatus(0, 0)).toBe("niet_gepland");
  });

  it("toont maanden compact", () => {
    expect(maandenTekst([3, 4, 5, 6, 7, 8, 9, 10])).toBe("mrt–okt");
    expect(maandenTekst([4, 6, 9])).toBe("apr, jun, sep");
    expect(maandenTekst([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])).toBe("hele jaar");
  });
});
