import { describe, expect, it } from "vitest";
import { beslisRoute, ingangVoorPad, veiligVolgende, type RouteInvoer } from "@/lib/rollen";

const anoniem = { ingelogd: false, rol: null, aal: null } as const;
const hovenier = { ingelogd: true, rol: "hovenier", aal: "aal1" } as const;
const opdrachtgever = { ingelogd: true, rol: "opdrachtgever", aal: "aal1" } as const;
const beheerderAal1 = { ingelogd: true, rol: "beheerder", aal: "aal1" } as const;
const beheerderAal2 = { ingelogd: true, rol: "beheerder", aal: "aal2" } as const;

const besluit = (pad: string, w: Omit<RouteInvoer, "pad">) => beslisRoute({ pad, ...w });

describe("beslisRoute", () => {
  it("stuurt anonieme bezoekers naar inloggen met vervolgpad", () => {
    expect(besluit("/", anoniem)).toEqual({ soort: "redirect", naar: "/inloggen" });
    expect(besluit("/beheer/gebruikers", anoniem)).toEqual({
      soort: "redirect",
      naar: "/inloggen?volgende=%2Fbeheer%2Fgebruikers",
    });
  });

  it("laat publieke paden door", () => {
    expect(besluit("/inloggen", anoniem)).toEqual({ soort: "door" });
    expect(besluit("/auth/bevestig", anoniem)).toEqual({ soort: "door" });
    expect(besluit("/geen-toegang", hovenier)).toEqual({ soort: "door" });
  });

  it("stuurt elke rol vanaf / naar de eigen ingang", () => {
    expect(besluit("/", hovenier)).toEqual({ soort: "redirect", naar: "/veld" });
    expect(besluit("/", opdrachtgever)).toEqual({ soort: "redirect", naar: "/portaal" });
    expect(besluit("/", beheerderAal2)).toEqual({ soort: "redirect", naar: "/beheer" });
    expect(besluit("/inloggen", hovenier)).toEqual({ soort: "redirect", naar: "/veld" });
  });

  it("geeft 403 bij een verkeerde ingang", () => {
    expect(besluit("/beheer", hovenier)).toEqual({ soort: "verboden" });
    expect(besluit("/beheer/gebruikers", opdrachtgever)).toEqual({ soort: "verboden" });
    expect(besluit("/veld", opdrachtgever)).toEqual({ soort: "verboden" });
    expect(besluit("/portaal", hovenier)).toEqual({ soort: "verboden" });
    expect(besluit("/veld", beheerderAal2)).toEqual({ soort: "verboden" });
    expect(besluit("/mfa", hovenier)).toEqual({ soort: "verboden" });
  });

  it("eist 2FA (aal2) voor beheerders", () => {
    expect(besluit("/beheer", beheerderAal1)).toEqual({ soort: "redirect", naar: "/mfa?volgende=%2Fbeheer" });
    expect(besluit("/mfa", beheerderAal1)).toEqual({ soort: "door" });
    expect(besluit("/beheer/projecten", beheerderAal2)).toEqual({ soort: "door" });
  });

  it("matcht prefixen exact (geen /beheerder-lek)", () => {
    expect(ingangVoorPad("/beheerder")).toBeNull();
    expect(ingangVoorPad("/veldwerk")).toBeNull();
    expect(ingangVoorPad("/veld/project/1")).toBe("hovenier");
  });

  it("stuurt ingelogde gebruikers zonder account naar uitleg", () => {
    expect(besluit("/veld", { ingelogd: true, rol: null, aal: "aal1" })).toEqual({
      soort: "redirect",
      naar: "/geen-toegang?reden=geen-account",
    });
  });
});

describe("veiligVolgende", () => {
  it("staat alleen interne paden toe", () => {
    expect(veiligVolgende("/beheer")).toBe("/beheer");
    expect(veiligVolgende("https://evil.example")).toBe("/");
    expect(veiligVolgende("//evil.example")).toBe("/");
    expect(veiligVolgende("/\\evil.example")).toBe("/");
    expect(veiligVolgende(null, "/beheer")).toBe("/beheer");
  });
});
