import { expect, test } from "@playwright/test";
import { aantalMails, loginAlsBeheerder, loginMetCode, loginMetLink, vraagLinkAan } from "./hulp";

test.describe("Fase 1 – fundament", () => {
  test("anonieme bezoeker wordt naar inloggen gestuurd", async ({ page }) => {
    await page.goto("/beheer/gebruikers");
    await expect(page).toHaveURL(/\/inloggen\?volgende=%2Fbeheer%2Fgebruikers/);
    await expect(page.getByRole("heading", { name: "Inloggen" })).toBeVisible();
  });

  test("onbekend adres krijgt dezelfde melding maar geen mail", async ({ page }) => {
    await vraagLinkAan(page, "onbekend@nergens.test");
    expect(await aantalMails("onbekend@nergens.test")).toBe(0);
  });

  test("gedeactiveerde licentie kan niet inloggen", async ({ page }) => {
    const voor = await aantalMails("tim@eijkelboom.test");
    await vraagLinkAan(page, "tim@eijkelboom.test");
    await page.waitForTimeout(1500);
    expect(await aantalMails("tim@eijkelboom.test")).toBe(voor);
  });

  test("hovenier: magic link → /veld, alleen eigen projecten, /beheer geeft 403", async ({ page }) => {
    await loginMetLink(page, "hovenier@eijkelboom.test");
    await expect(page).toHaveURL(/\/veld$/);
    const lijst = page.getByTestId("mijn-projecten");
    await expect(lijst).toContainText("Herinrichting Park Lindehof");
    await expect(lijst).toContainText("Onderhoud openbaar groen wijk Noord");
    await expect(lijst).not.toContainText("Brede School");

    const res = await page.goto("/beheer");
    expect(res?.status()).toBe(403);
    await expect(page.getByRole("heading", { name: "Geen toegang (403)" })).toBeVisible();

    expect((await page.goto("/portaal"))?.status()).toBe(403);
  });

  test("opdrachtgever: code → /portaal, alleen projecten eigen organisatie", async ({ page }) => {
    await loginMetCode(page, "opdrachtgever@lindewaard.test");
    await expect(page).toHaveURL(/\/portaal$/);
    const lijst = page.getByTestId("portaal-projecten");
    await expect(lijst).toContainText("2026-014");
    await expect(lijst).toContainText("2026-O03");
    await expect(lijst).not.toContainText("2026-021");
    await expect(lijst).not.toContainText("budget");
    expect((await page.goto("/veld"))?.status()).toBe(403);
    expect((await page.goto("/beheer"))?.status()).toBe(403);
  });

  test("beheerder: 2FA verplicht, gebruiker aanmaken, toewijzen, deactiveren, auditlog", async ({ page }) => {
    await loginAlsBeheerder(page, "erik@eijkelboom.test");
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

    // Licentie aanmaken
    await page.goto("/beheer/gebruikers");
    const voor = Number(await page.getByTestId("licenties-hovenier").innerText().then((t) => t.split("/")[0]));
    const email = `nieuw-${Date.now()}@eijkelboom.test`;
    await page.getByLabel("Naam").first().fill("Noah Mulder");
    await page.getByLabel("E-mailadres").fill(email);
    await page.getByRole("button", { name: "Account aanmaken" }).click();
    await expect(page.getByText("Account voor Noah Mulder is aangemaakt")).toBeVisible();
    await expect(page.getByTestId("licenties-hovenier")).toContainText(String(voor + 1));

    // Toewijzen aan schoolplein-project
    await page.goto("/beheer/projecten");
    await page.getByRole("link", { name: "Groene speelplaats Brede School De Esch" }).click();
    await page.getByLabel("Hovenier", { exact: true }).selectOption({ label: "Noah Mulder" });
    await page.getByRole("button", { name: "Toewijzen" }).click();
    await expect(page.getByTestId("projectleden")).toContainText("Noah Mulder");

    // Deactiveren
    await page.goto("/beheer/gebruikers");
    page.once("dialog", (d) => d.accept());
    await page.getByTestId(`gebruiker-${email}`).getByRole("button", { name: "Deactiveren" }).click();
    await expect(page.getByTestId(`gebruiker-${email}`)).toContainText("Gedeactiveerd");
    await expect(page.getByTestId("licenties-hovenier")).toContainText(String(voor));

    // Auditlog toont wie wat deed
    await page.goto("/beheer/audit?tabel=gebruikers");
    await expect(page.getByRole("row", { name: /Erik Jansen.*Gewijzigd.*actief/ }).first()).toBeVisible();
  });

  test("beheerder zonder 2FA wordt naar /mfa gestuurd", async ({ page }) => {
    await loginMetLink(page, "beheerder@eijkelboom.test");
    await expect(page).toHaveURL(/\/mfa/);
    await page.goto("/beheer/gebruikers");
    await expect(page).toHaveURL(/\/mfa\?volgende=%2Fbeheer%2Fgebruikers/);
  });
});
