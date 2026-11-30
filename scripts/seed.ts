/**
 * Realistische testdata. Draai na `supabase db reset`:  pnpm db:seed
 * Gebruikt de service role (omzeilt RLS) – nooit tegen productie draaien.
 */
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const key = process.env.SUPABASE_SECRET_KEY;
if (!key) throw new Error("SUPABASE_SECRET_KEY ontbreekt (zie .env.local)");
if (!/127\.0\.0\.1|localhost/.test(url) && process.env.SEED_TOESTAAN !== "ja") {
  throw new Error(`Seed weigert te draaien tegen ${url}. Zet SEED_TOESTAAN=ja als je dit echt wilt (alleen staging).`);
}

const db = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

function check<T>(res: { data: T; error: unknown }, wat: string): NonNullable<T> {
  if (res.error) throw new Error(`${wat}: ${JSON.stringify(res.error)}`);
  return res.data as NonNullable<T>;
}

async function gebruiker(email: string, naam: string, rol: "beheerder" | "hovenier" | "opdrachtgever", organisatie_id: string, telefoon?: string) {
  const { data, error } = await db.auth.admin.createUser({
    email,
    email_confirm: true,
    app_metadata: { rol, organisatie_id, naam, telefoon },
  });
  if (error) throw new Error(`gebruiker ${email}: ${error.message}`);
  return data.user.id;
}

async function main() {
  // --- Organisaties ---------------------------------------------------
  const orgs = check(
    await db
      .from("organisaties")
      .insert([
        { naam: "Eijkelboom Groen B.V.", type: "eigen", adres: "Kwekerijweg 12", postcode: "3941 ZX", plaats: "Doorn", telefoon: "0343 123 456", email: "info@eijkelboom.test", kvk_nummer: "12345678" },
        { naam: "Gemeente Lindewaard", type: "opdrachtgever", adres: "Raadhuisplein 1", postcode: "3951 AA", plaats: "Lindewaard", telefoon: "0343 987 654", email: "openbareruimte@lindewaard.test" },
        { naam: "Woonstichting De Linde", type: "opdrachtgever", adres: "Stationsstraat 40", postcode: "3971 BC", plaats: "Driebergen", email: "vastgoed@delinde.test" },
        { naam: "VvE Parkzicht", type: "opdrachtgever", adres: "Parklaan 2", postcode: "3705 AB", plaats: "Zeist" },
      ], { defaultToNull: false })
      .select("id, naam"),
    "organisaties",
  );
  const org = (naam: string) => orgs.find((o) => o.naam === naam)!.id;
  const eigen = org("Eijkelboom Groen B.V.");
  const lindewaard = org("Gemeente Lindewaard");
  const deLinde = org("Woonstichting De Linde");

  check(await db.from("app_instellingen").update({ bedrijfsnaam: "Eijkelboom Groen B.V.", max_licenties: { hovenier: 15, opdrachtgever: 40 } }).eq("id", 1), "instellingen");

  // --- Gebruikers ----------------------------------------------------
  const marieke = await gebruiker("beheerder@eijkelboom.test", "Marieke van Dijk", "beheerder", eigen, "06 12345678");
  const erik = await gebruiker("erik@eijkelboom.test", "Erik Jansen", "beheerder", eigen);
  const sander = await gebruiker("hovenier@eijkelboom.test", "Sander Bos", "hovenier", eigen, "06 23456789");
  const fleur = await gebruiker("fleur@eijkelboom.test", "Fleur de Wit", "hovenier", eigen);
  const tim = await gebruiker("tim@eijkelboom.test", "Tim Visser", "hovenier", eigen);
  const yusuf = await gebruiker("yusuf@eijkelboom.test", "Yusuf Demir", "hovenier", eigen);
  await gebruiker("opdrachtgever@lindewaard.test", "Petra Smit", "opdrachtgever", lindewaard);
  await gebruiker("a.elamrani@delinde.test", "Ahmed El Amrani", "opdrachtgever", deLinde);

  // Tim is uit dienst: licentie gedeactiveerd (historie blijft).
  check(await db.from("gebruikers").update({ actief: false }).eq("id", tim), "tim deactiveren");
  await db.auth.admin.updateUserById(tim, { ban_duration: "876000h" });

  check(
    await db.from("contactpersonen").insert([
      { organisatie_id: lindewaard, naam: "Petra Smit", functie: "Toezichthouder openbare ruimte", email: "opdrachtgever@lindewaard.test", telefoon: "06 34567890" },
      { organisatie_id: lindewaard, naam: "Johan Kok", functie: "Beheerder groen", email: "j.kok@lindewaard.test" },
      { organisatie_id: deLinde, naam: "Ahmed El Amrani", functie: "Projectleider vastgoed", email: "a.elamrani@delinde.test" },
    ], { defaultToNull: false }),
    "contactpersonen",
  );

  // --- Projecten (RD-coördinaten, omgeving Doorn/Driebergen/Zeist) --------
  const projecten = check(
    await db
      .from("projecten")
      .insert([
        {
          nummer: "2026-014", naam: "Herinrichting Park Lindehof", type: "aanleg", status: "in_uitvoering",
          opdrachtgever_id: lindewaard, projectleider_id: marieke,
          adres: "Lindehoflaan", postcode: "3951 KL", plaats: "Lindewaard",
          locatie: "SRID=28992;POINT(152430 449870)", startdatum: "2026-09-01", einddatum: "2026-12-19",
          omschrijving: "Nieuwe padenstructuur in gebakken klinkers, wadi, 48 bomen en vaste planten in het centrale parkdeel.",
          portaal_toon_uren: false, portaal_toon_prijzen: false,
        },
        {
          nummer: "2026-021", naam: "Groene speelplaats Brede School De Esch", type: "aanleg", status: "voorbereiding",
          opdrachtgever_id: deLinde, projectleider_id: erik,
          adres: "Eschweg 5", postcode: "3971 RT", plaats: "Driebergen",
          locatie: "SRID=28992;POINT(149810 447120)", startdatum: "2027-01-11", einddatum: "2027-03-26",
          omschrijving: "Vergroenen schoolplein: tegels eruit, speelheuvel, wilgentunnel en natuurlijke speelaanleidingen.",
        },
        {
          nummer: "2026-O03", naam: "Onderhoud openbaar groen wijk Noord", type: "onderhoud", status: "in_onderhoud",
          opdrachtgever_id: lindewaard, projectleider_id: marieke,
          plaats: "Lindewaard", locatie: "SRID=28992;POINT(152900 451200)",
          startdatum: "2026-01-01", einddatum: "2028-12-31",
          omschrijving: "Driejarig beeldbestek wijk Noord: gazons, heesters, hagen en verhardingen (CROW-niveau B, centrum A).",
        },
        {
          nummer: "2025-031", naam: "Tuinrenovatie appartementencomplex Parkzicht", type: "aanleg", status: "afgesloten",
          opdrachtgever_id: org("VvE Parkzicht"), projectleider_id: erik, plaats: "Zeist",
          startdatum: "2025-04-01", einddatum: "2025-06-30",
        },
      ], { defaultToNull: false })
      .select("id, nummer"),
    "projecten",
  );
  const pid = (nr: string) => projecten.find((p) => p.nummer === nr)!.id;

  check(
    await db.from("project_intern").insert([
      { project_id: pid("2026-014"), budget_totaal: 186500, interne_notities: "Stelpost bomen nog verrekenen met kwekerij. Let op kabels en leidingen bij noordingang (KLIC 26G0123456)." },
      { project_id: pid("2026-021"), budget_totaal: 74250, interne_notities: "Subsidie Groene Schoolpleinen aangevraagd – oplevering vóór 1 april." },
      { project_id: pid("2026-O03"), budget_totaal: 128000, interne_notities: "Jaarbudget. Indexatie per 1 januari." },
      { project_id: pid("2025-031"), budget_totaal: 41800 },
    ]),
    "project_intern",
  );

  check(
    await db.from("projectleden").insert([
      { project_id: pid("2026-014"), gebruiker_id: sander, functie: "voorman" },
      { project_id: pid("2026-014"), gebruiker_id: fleur },
      { project_id: pid("2026-O03"), gebruiker_id: sander },
      { project_id: pid("2026-O03"), gebruiker_id: yusuf, functie: "voorman" },
      { project_id: pid("2026-021"), gebruiker_id: fleur, functie: "voorman" },
      { project_id: pid("2025-031"), gebruiker_id: tim },
    ], { defaultToNull: false }),
    "projectleden",
  );

  // --- Posten park Lindehof (RAW-achtige codering) -------------------------
  const posten: { code: string; omschrijving: string; eenheid: string; hoeveelheid: number; prijs: number; fase: string; deelgebied: string }[] = [
    { code: "21.01.01", omschrijving: "Opbreken bestaande tegelverharding 30x30", eenheid: "m2", hoeveelheid: 640, prijs: 6.85, fase: "1 Sloop", deelgebied: "Centrum" },
    { code: "21.02.01", omschrijving: "Rooien bomen stamomtrek 50–80 cm incl. stobbe frezen", eenheid: "st", hoeveelheid: 7, prijs: 385, fase: "1 Sloop", deelgebied: "Noord" },
    { code: "22.01.01", omschrijving: "Ontgraven cunet t.b.v. padverharding, 35 cm", eenheid: "m3", hoeveelheid: 312, prijs: 14.2, fase: "2 Grondwerk", deelgebied: "Centrum" },
    { code: "22.03.01", omschrijving: "Aanbrengen funderingszand, verdicht", eenheid: "m3", hoeveelheid: 268, prijs: 21.5, fase: "2 Grondwerk", deelgebied: "Centrum" },
    { code: "22.05.02", omschrijving: "Aanleg wadi incl. afvoer en infiltratievoorziening", eenheid: "post", hoeveelheid: 1, prijs: 14250, fase: "2 Grondwerk", deelgebied: "Zuid" },
    { code: "31.01.01", omschrijving: "Bestraten gebakken klinkers WF, keperverband", eenheid: "m2", hoeveelheid: 890, prijs: 38.75, fase: "3 Verharding", deelgebied: "Centrum" },
    { code: "31.04.01", omschrijving: "Plaatsen opsluitband betonband 10x20", eenheid: "m1", hoeveelheid: 415, prijs: 17.9, fase: "3 Verharding", deelgebied: "Centrum" },
    { code: "41.01.01", omschrijving: "Leveren en planten boom 20–25, incl. boomkrat en verankering", eenheid: "st", hoeveelheid: 48, prijs: 685, fase: "4 Beplanting", deelgebied: "Noord" },
    { code: "41.03.01", omschrijving: "Leveren en planten vaste planten P9, 7 st/m²", eenheid: "m2", hoeveelheid: 520, prijs: 31.4, fase: "4 Beplanting", deelgebied: "Centrum" },
    { code: "41.05.01", omschrijving: "Inzaaien kruidenrijk grasland incl. grondbewerking", eenheid: "m2", hoeveelheid: 2350, prijs: 1.95, fase: "4 Beplanting", deelgebied: "Zuid" },
    { code: "51.01.01", omschrijving: "Plaatsen parkbank hardhout met rugleuning", eenheid: "st", hoeveelheid: 8, prijs: 1240, fase: "5 Inrichting", deelgebied: "Centrum" },
  ];
  const ingevoegd = check(
    await db
      .from("aanleg_posten")
      .insert(
        posten.map((p, i) => ({
          project_id: pid("2026-014"), code: p.code, omschrijving: p.omschrijving, eenheid: p.eenheid,
          begrote_hoeveelheid: p.hoeveelheid, fase: p.fase, deelgebied: p.deelgebied, volgorde: (i + 1) * 10,
        })),
      )
      .select("id, code"),
    "aanleg_posten",
  );
  check(
    await db.from("aanleg_post_prijzen").insert(
      ingevoegd.map((r) => ({ post_id: r.id, eenheidsprijs: posten.find((p) => p.code === r.code)!.prijs })),
    ),
    "prijzen",
  );

  const schoolplein = [
    { code: "21.01.02", omschrijving: "Opbreken betontegels 30x30 schoolplein", eenheid: "m2", begrote_hoeveelheid: 760 },
    { code: "22.04.01", omschrijving: "Aanbrengen speelheuvel, teelaarde, h=1,2 m", eenheid: "m3", begrote_hoeveelheid: 95 },
    { code: "41.07.01", omschrijving: "Wilgentunnel, levende wilgentenen, l=12 m", eenheid: "m1", begrote_hoeveelheid: 12 },
    { code: "41.03.02", omschrijving: "Inheemse heesters C3, 1 st/m²", eenheid: "m2", begrote_hoeveelheid: 210 },
  ];
  check(
    await db.from("aanleg_posten").insert(schoolplein.map((p, i) => ({ ...p, project_id: pid("2026-021"), volgorde: (i + 1) * 10 }))),
    "posten schoolplein",
  );

  // --- Onderhoud wijk Noord ---------------------------------------------
  const ond = pid("2026-O03");
  check(await db.from("onderhoud_contracten").insert({ project_id: ond, contractnummer: "LW-2026-GR-07", startdatum: "2026-01-01", einddatum: "2028-12-31", omschrijving: "Beeldbestek openbaar groen wijk Noord" }), "contract");
  const gebieden = check(
    await db
      .from("onderhoud_gebieden")
      .insert([
        { project_id: ond, code: "N1", naam: "Centrum Noord (winkelgebied)", beeldkwaliteit: "A", oppervlakte_m2: 6800, volgorde: 10 },
        { project_id: ond, code: "N2", naam: "Woonwijk Bloemenbuurt", beeldkwaliteit: "B", oppervlakte_m2: 21400, volgorde: 20 },
        { project_id: ond, code: "N3", naam: "Groenstrook Noorderweg", beeldkwaliteit: "C", oppervlakte_m2: 9300, volgorde: 30 },
      ])
      .select("id, code"),
    "gebieden",
  );
  const gid = (c: string) => gebieden.find((g) => g.code === c)!.id;
  const werk = [
    { code: "GZ01", omschrijving: "Maaien gazon (cirkelmaaier)", gebied_id: gid("N2"), eenheid: "m2", hoeveelheid: 12600, frequentie_per_jaar: 20, maanden: [3, 4, 5, 6, 7, 8, 9, 10], prijs: 315 },
    { code: "GZ02", omschrijving: "Maaien gazon centrum incl. kantsnijden", gebied_id: gid("N1"), eenheid: "m2", hoeveelheid: 2100, frequentie_per_jaar: 26, maanden: [3, 4, 5, 6, 7, 8, 9, 10, 11], prijs: 148 },
    { code: "HS01", omschrijving: "Snoeien heesters (vormsnoei)", gebied_id: gid("N2"), eenheid: "m2", hoeveelheid: 3400, frequentie_per_jaar: 1, maanden: [11, 12, 1, 2], prijs: 2380 },
    { code: "HG01", omschrijving: "Knippen hagen", gebied_id: gid("N1"), eenheid: "m1", hoeveelheid: 860, frequentie_per_jaar: 2, maanden: [6, 9], prijs: 690 },
    { code: "OV01", omschrijving: "Onkruidbeheersing verharding (borstelen)", gebied_id: gid("N1"), eenheid: "m2", hoeveelheid: 4700, frequentie_per_jaar: 6, maanden: [4, 5, 6, 7, 8, 9], prijs: 420 },
    { code: "BL01", omschrijving: "Blad ruimen", gebied_id: null, eenheid: "post", hoeveelheid: 1, frequentie_per_jaar: 4, maanden: [10, 11, 12], prijs: 1150 },
    { code: "BR01", omschrijving: "Maaien en afvoeren bermen (ecologisch)", gebied_id: gid("N3"), eenheid: "m2", hoeveelheid: 9300, frequentie_per_jaar: 2, maanden: [6, 9], prijs: 980 },
  ];
  const werkIds = check(
    await db
      .from("onderhoud_werkzaamheden")
      .insert(werk.map((w, i) => ({ code: w.code, omschrijving: w.omschrijving, gebied_id: w.gebied_id, eenheid: w.eenheid, hoeveelheid: w.hoeveelheid, frequentie_per_jaar: w.frequentie_per_jaar, maanden: w.maanden, project_id: ond, volgorde: (i + 1) * 10 })), { defaultToNull: false })
      .select("id, code"),
    "werkzaamheden",
  );
  const wid = (c: string) => werkIds.find((w) => w.code === c)!.id;
  check(await db.from("onderhoud_werkzaamheid_prijzen").insert(werk.map((w) => ({ werkzaamheid_id: wid(w.code), prijs_per_keer: w.prijs }))), "prijzen onderhoud");

  // --- Registraties -------------------------------------------------------
  const vandaag = new Date();
  const dag = (terug: number) => {
    const d = new Date(vandaag);
    d.setDate(d.getDate() - terug);
    return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" }).format(d);
  };
  const postId = (code: string) => ingevoegd.find((p) => p.code === code)!.id;
  type Reg = {
    project: string; datum: string; door: string; status: "ingediend" | "goedgekeurd" | "vergrendeld"; notitie: string; weer?: string;
    uren: [string, number][]; hoev?: [string, number][]; uitv?: [string, number][]; materieel?: [string, number][];
  };
  const regs: Reg[] = [
    { project: "2026-014", datum: dag(15), door: sander, status: "vergrendeld", weer: "Bewolkt", notitie: "Tegels centrumdeel opgebroken en afgevoerd. Twee bomen noordzijde gerooid.", uren: [[sander, 8], [fleur, 8]], hoev: [["21.01.01", 420], ["21.02.01", 2]], materieel: [["Minigraver 1,8 t", 7]] },
    { project: "2026-014", datum: dag(14), door: sander, status: "goedgekeurd", weer: "Zonnig", notitie: "Restant tegels opgebroken, cunet ontgraven.", uren: [[sander, 8], [fleur, 7.5]], hoev: [["21.01.01", 230], ["22.01.01", 118]], materieel: [["Minigraver 1,8 t", 8], ["Kipper 3,5 t", 4]] },
    { project: "2026-014", datum: dag(8), door: fleur, status: "goedgekeurd", weer: "Lichte regen", notitie: "Zandpakket aangebracht en verdicht.", uren: [[fleur, 8], [sander, 8]], hoev: [["22.01.01", 104], ["22.03.01", 150]], materieel: [["Trilplaat", 6]] },
    { project: "2026-014", datum: dag(2), door: sander, status: "ingediend", weer: "Zonnig", notitie: "Start bestrating hoofdpad, banden gesteld.", uren: [[sander, 8.5], [fleur, 8.5]], hoev: [["31.04.01", 186], ["31.01.01", 140]] },
    { project: "2026-014", datum: dag(1), door: fleur, status: "ingediend", weer: "Bewolkt", notitie: "Klinkers keperverband, 3 bomen geplant. Let op: post 22.01.01 loopt uit door slechte ondergrond.", uren: [[fleur, 8], [sander, 8]], hoev: [["31.01.01", 155], ["41.01.01", 3], ["22.01.01", 120]] },
    { project: "2026-O03", datum: dag(20), door: yusuf, status: "goedgekeurd", weer: "Zonnig", notitie: "Bloemenbuurt gemaaid, centrum geborsteld.", uren: [[yusuf, 8], [sander, 6]], uitv: [["GZ01", 1], ["OV01", 1]], materieel: [["Cirkelmaaier", 6], ["Veegmachine", 3]] },
    { project: "2026-O03", datum: dag(6), door: yusuf, status: "goedgekeurd", weer: "Bewolkt", notitie: "Blad geruimd centrum en Noorderweg.", uren: [[yusuf, 8], [sander, 8]], uitv: [["BL01", 1]], materieel: [["Bladblazer", 6]] },
    { project: "2026-O03", datum: dag(1), door: sander, status: "ingediend", weer: "Wind", notitie: "Vormsnoei heesters Bloemenbuurt, deel 1.", uren: [[sander, 8], [yusuf, 8]], uitv: [["HS01", 0.5]] },
  ];
  for (const r of regs) {
    const { data: reg, error } = await db
      .from("registraties")
      .insert({ client_id: crypto.randomUUID(), project_id: pid(r.project), datum: r.datum, gebruiker_id: r.door, status: r.status === "vergrendeld" ? "goedgekeurd" : r.status, notitie: r.notitie, weer: r.weer ?? null })
      .select("id")
      .single();
    if (error) throw new Error(`registratie: ${error.message}`);
    check(await db.from("registratie_uren").insert(r.uren.map(([g, u]) => ({ registratie_id: reg.id, gebruiker_id: g, uren: u }))), "uren");
    if (r.hoev) check(await db.from("registratie_hoeveelheden").insert(r.hoev.map(([c, h]) => ({ registratie_id: reg.id, post_id: postId(c), hoeveelheid: h })) as never), "hoeveelheden");
    if (r.uitv) check(await db.from("uitvoeringen").insert(r.uitv.map(([c, n]) => ({ registratie_id: reg.id, werkzaamheid_id: wid(c), aantal_keer: n }))), "uitvoeringen");
    if (r.materieel) check(await db.from("registratie_materieel").insert(r.materieel.map(([o, u]) => ({ registratie_id: reg.id, omschrijving: o, uren: u }))), "materieel");
    if (r.status !== "ingediend") check(await db.from("registraties").update({ goedgekeurd_door: marieke }).eq("id", reg.id), "goedkeurder");
    if (r.status === "vergrendeld") check(await db.from("registraties").update({ status: "vergrendeld" }).eq("id", reg.id), "vergrendelen");
  }

  // --- Meer-/minderwerk, oplevering, schouw --------------------------------
  check(
    await db.from("meerminderwerk").insert(
      [
        { project_id: pid("2026-014"), soort: "meerwerk", omschrijving: "Extra grondverbetering noordingang (slechte ondergrond)", hoeveelheid: 85, eenheid: "m3", bedrag: 3240, status: "aangevraagd", toelichting: "Veenlaag aangetroffen onder cunet, zie registratie." },
        { project_id: pid("2026-014"), soort: "meerwerk", omschrijving: "Extra parkbank bij speelplek", hoeveelheid: 1, eenheid: "st", bedrag: 1240, status: "akkoord", besloten_op: dag(10) },
        { project_id: pid("2026-014"), soort: "minderwerk", omschrijving: "Vervallen boomkrat bij kabeltracé", hoeveelheid: 2, eenheid: "st", bedrag: 560, status: "akkoord", besloten_op: dag(10) },
      ],
      { defaultToNull: false },
    ),
    "meerminderwerk",
  );
  check(
    await db.from("opleverpunten").insert(
      [
        { project_id: pid("2025-031"), omschrijving: "Tegels bij entree opnieuw leggen (verzakt)", locatie_omschrijving: "Hoofdingang", status: "gereed" },
        { project_id: pid("2026-014"), omschrijving: "Voegen bijvegen hoofdpad", locatie_omschrijving: "Hoofdpad, tussen bank 2 en 4" },
        { project_id: pid("2026-014"), omschrijving: "Boomband boom 17 te strak", locatie_omschrijving: "Noordrand" },
      ],
      { defaultToNull: false },
    ),
    "opleverpunten",
  );
  const { data: schouw } = await db.from("inspecties").insert({ project_id: ond, datum: dag(12), inspecteur_id: marieke, omschrijving: "Kwartaalschouw met gemeente" }).select("id").single();
  check(
    await db.from("inspectie_scores").insert([
      { inspectie_id: schouw!.id, gebied_id: gid("N1"), gemeten: "B", afwijking: "Onkruid in verharding Marktstraat", herstelactie: "Extra borstelronde binnen 1 week" },
      { inspectie_id: schouw!.id, gebied_id: gid("N2"), gemeten: "B" },
      { inspectie_id: schouw!.id, gebied_id: gid("N3"), gemeten: "C" },
    ]),
    "scores",
  );

  console.log("Seed klaar:");
  console.log("  beheerder      beheerder@eijkelboom.test   (Marieke van Dijk, 2FA instellen bij eerste login)");
  console.log("  beheerder      erik@eijkelboom.test        (Erik Jansen)");
  console.log("  hovenier       hovenier@eijkelboom.test    (Sander Bos: Park Lindehof + Onderhoud Noord)");
  console.log("  hovenier       fleur@eijkelboom.test       (Fleur de Wit: Park Lindehof + Schoolplein)");
  console.log("  opdrachtgever  opdrachtgever@lindewaard.test (Petra Smit, Gemeente Lindewaard)");
  console.log("  opdrachtgever  a.elamrani@delinde.test     (Ahmed El Amrani, Woonstichting De Linde)");
  console.log("  gedeactiveerd  tim@eijkelboom.test");
  void erik;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
