import path from "node:path";
import { devices, expect, test, type Browser, type Page } from "@playwright/test";
import { loginAlsBeheerder, loginMetLink } from "./hulp";

const FOTO = path.join(__dirname, "bestanden", "bestrating.jpg");
const CSV = path.join(__dirname, "bestanden", "posten.csv");
let beheerGeheim: string | undefined;

async function telefoon(browser: Browser) {
  const ctx = await browser.newContext({ ...devices["Pixel 7"], baseURL: "http://localhost:3000", locale: "nl-NL", timezoneId: "Europe/Amsterdam" });
  return { ctx, page: await ctx.newPage() };
}

async function beheerder(page: Page) {
  beheerGeheim = await loginAlsBeheerder(page, "beheerder@eijkelboom.test", beheerGeheim);
}

async function openProject(page: Page, naam: string) {
  await page.goto("/veld");
  await page.getByRole("link", { name: new RegExp(naam) }).click();
  await expect(page.getByRole("heading", { name: naam })).toBeVisible();
}

test.describe.configure({ mode: "serial", timeout: 120_000 });

test.describe("Fase 2 – registratie en goedkeuring", () => {
  test("kernflow: hovenier registreert offline met foto → sync → beheerder keurt goed", async ({ browser, page }) => {
    const { ctx, page: tel } = await telefoon(browser);
    await loginMetLink(tel, "fleur@eijkelboom.test");
    await openProject(tel, "Herinrichting Park Lindehof");
    await tel.getByRole("link", { name: "Nieuwe registratie" }).click();
    await expect(tel.getByTestId("post-31.01.01")).toBeVisible();

    // Bereik weg
    await ctx.setOffline(true);
    await tel.getByTestId("uren-ik").fill("7,5");
    await tel.getByLabel("Zoek post").fill("klinkers");
    await tel.getByLabel("Hoeveelheid 31.01.01", { exact: true }).fill("25");
    await tel.getByLabel("Notitie").fill("E2E: klinkers zijpad gelegd zonder bereik.");
    await tel.getByTestId("foto-invoer").setInputFiles(FOTO);
    await expect(tel.getByLabel("Bijschrift")).toBeVisible({ timeout: 15_000 });
    await tel.getByLabel("Bijschrift").fill("Zijpad na bestraten");
    await tel.getByRole("button", { name: "Indienen" }).click();

    await expect(tel.getByTestId("offline-opgeslagen")).toBeVisible();
    await expect(tel.getByTestId("sync-status")).toContainText("1 registratie wacht en 1 foto wacht op verbinding");

    // Bereik terug → automatisch verzonden
    await ctx.setOffline(false);
    await expect(tel.getByTestId("sync-status")).toBeHidden({ timeout: 20_000 });
    await tel.getByTestId("offline-opgeslagen").getByRole("link", { name: "Terug naar project" }).click();
    const nieuwste = tel.getByTestId("registraties-lijst").locator("li").first();
    await expect(nieuwste).toContainText("Ingediend");
    await expect(nieuwste).toContainText("7,5 uur · 1 foto's");
    await expect(nieuwste.getByRole("link", { name: "Wijzigen" })).toBeVisible();

    // Beheerder beoordeelt
    await beheerder(page);
    await page.goto("/beheer/registraties");
    const rij = page.getByTestId("registratie-tabel").getByRole("row").filter({ hasText: "E2E: klinkers zijpad" });
    await rij.getByRole("link").first().click();
    await expect(page.getByLabel("Hoeveelheid 31.01.01", { exact: true })).toHaveValue("25");
    const foto = page.getByRole("img", { name: "Zijpad na bestraten" });
    await expect(foto).toBeVisible();
    expect(await foto.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(100);
    expect(await foto.getAttribute("src")).toContain("token="); // signed URL

    // Corrigeren (komt in auditlog) en goedkeuren
    await page.getByLabel("Hoeveelheid 31.01.01", { exact: true }).fill("24");
    await page.getByRole("button", { name: "Correctie opslaan" }).click();
    await expect(page.getByText("Correctie opgeslagen")).toBeVisible();
    await page.getByRole("button", { name: "Goedkeuren" }).click();
    await expect(page.getByTestId("registratie-status")).toHaveText("Goedgekeurd");
    await page.reload();
    await expect(page.getByTestId("registratie-historie")).toContainText('hoeveelheid: 25 → 24');

    // Hovenier kan goedgekeurde registratie niet meer wijzigen
    await tel.reload();
    const na = tel.getByTestId("registraties-lijst").locator("li").first();
    await expect(na).toContainText("Goedgekeurd");
    await expect(na.getByRole("link", { name: "Wijzigen" })).toHaveCount(0);
    await ctx.close();
  });

  test("veld-app opent het registratieformulier offline (service worker + lokaal pakket)", async ({ browser }) => {
    const { ctx, page: tel } = await telefoon(browser);
    await loginMetLink(tel, "hovenier@eijkelboom.test");
    await expect(tel.getByTestId("mijn-projecten")).toBeVisible();
    // Wacht tot de service worker actief is en de pagina's heeft voorgeladen.
    await tel.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      await new Promise<void>((ok) => {
        navigator.serviceWorker.addEventListener("message", (e) => e.data?.type === "gewarmd" && ok());
        reg.active?.postMessage({ type: "warm", urls: [] });
        setTimeout(ok, 15_000);
      });
    });
    const href = await tel.getByRole("link", { name: /Onderhoud openbaar groen/ }).getAttribute("href");
    await tel.goto(`${href}/registratie`);
    await expect(tel.getByText("Uitgevoerde werkzaamheden")).toBeVisible();

    await ctx.setOffline(true);
    await tel.reload();
    await expect(tel.getByRole("heading", { name: "Nieuwe registratie" })).toBeVisible();
    await expect(tel.getByText("Maaien gazon (cirkelmaaier)")).toBeVisible();
    await tel.getByRole("button", { name: /Maaien gazon \(cirkelmaaier\)/ }).click();
    await tel.getByTestId("uren-ik").fill("6");
    await tel.getByRole("button", { name: "Indienen" }).click();
    await expect(tel.getByTestId("offline-opgeslagen")).toBeVisible();
    await ctx.setOffline(false);
    await expect(tel.getByTestId("sync-status")).toBeHidden({ timeout: 20_000 });
    await ctx.close();
  });

  test("beheerder importeert posten uit CSV met kolomkoppeling", async ({ page }) => {
    await beheerder(page);
    await page.goto("/beheer/projecten");
    await page.getByRole("link", { name: "Herinrichting Park Lindehof" }).click();
    await page.getByRole("link", { name: "Posten & voortgang" }).click();
    await page.getByTestId("import-bestand").setInputFiles(CSV);
    await expect(page.getByLabel("Kolom voor Eenheidsprijs")).toHaveValue("4");
    await expect(page.getByText('Rij 5: Onbekende eenheid "furlong" (post 60.03)')).toBeVisible();
    await page.getByRole("button", { name: "Importeer 2 posten" }).click();
    await expect(page.getByText("2 posten geïmporteerd")).toBeVisible();
    const rij = page.getByTestId("post-60.02");
    await expect(rij).toContainText("Plaatsen afvalbak");
    await expect(rij).toContainText("€ 485,00");
  });

  test("hovenier ziet geen prijzen en kan niet bij beheer-registraties", async ({ browser }) => {
    const { ctx, page: tel } = await telefoon(browser);
    await loginMetLink(tel, "hovenier@eijkelboom.test");
    await openProject(tel, "Herinrichting Park Lindehof");
    await expect(tel.getByText("Voortgang posten")).toBeVisible();
    await expect(tel.locator("body")).not.toContainText("€");
    expect((await tel.goto("/beheer/registraties"))?.status()).toBe(403);
    await ctx.close();
  });
});
