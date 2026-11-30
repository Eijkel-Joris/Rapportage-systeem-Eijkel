import { expect, type Page } from "@playwright/test";
import { generate } from "otplib";

const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";

interface MailpitBericht {
  ID: string;
  Created: string;
}

/** Wacht op de nieuwste mail aan `email` die na `sinds` binnenkwam en geef de tekst terug. */
export async function wachtOpMail(email: string, sinds: Date): Promise<{ tekst: string; html: string }> {
  for (let i = 0; i < 40; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}&limit=5`);
    const data = (await res.json()) as { messages: MailpitBericht[] };
    const nieuw = data.messages.find((m) => new Date(m.Created) >= new Date(sinds.getTime() - 1000));
    if (nieuw) {
      const bericht = (await (await fetch(`${MAILPIT}/api/v1/message/${nieuw.ID}`)).json()) as { Text: string; HTML: string };
      return { tekst: bericht.Text, html: bericht.HTML };
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Geen mail ontvangen voor ${email}`);
}

export async function aantalMails(email: string): Promise<number> {
  const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
  return ((await res.json()) as { messages_count: number }).messages_count;
}

export async function vraagLinkAan(page: Page, email: string) {
  const sinds = new Date();
  await page.goto("/inloggen");
  await page.getByLabel("E-mailadres").fill(email);
  await page.getByRole("button", { name: "Stuur inloglink" }).click();
  await expect(page.getByText("Als dit adres bij ons bekend is")).toBeVisible();
  return sinds;
}

/** Inloggen door op de magic link in de mail te klikken. */
export async function loginMetLink(page: Page, email: string) {
  const sinds = await vraagLinkAan(page, email);
  const { html } = await wachtOpMail(email, sinds);
  const link = html.match(/href="([^"]*token_hash=[^"]*)"/)?.[1]?.replace(/&amp;/g, "&");
  if (!link) throw new Error("Geen inloglink in mail");
  await page.goto(link);
}

/** Inloggen met de 6-cijferige code uit de mail (PWA-scenario). */
export async function loginMetCode(page: Page, email: string) {
  const sinds = await vraagLinkAan(page, email);
  const { tekst } = await wachtOpMail(email, sinds);
  const code = tekst.match(/\b(\d{6})\b/)?.[1];
  if (!code) throw new Error("Geen code in mail");
  await page.getByLabel("Code").fill(code);
  await page.getByRole("button", { name: "Inloggen met code" }).click();
}

/** Beheerder: magic link + TOTP instellen (eerste keer) of invoeren. Geeft het geheim terug. */
export async function loginAlsBeheerder(page: Page, email: string, geheim?: string): Promise<string> {
  await loginMetLink(page, email);
  await expect(page).toHaveURL(/\/mfa/);
  let sleutel = geheim;
  if (!sleutel) {
    sleutel = (await page.getByTestId("totp-geheim").textContent())!.trim();
  }
  await page.getByLabel("Code").fill(await generate({ secret: sleutel }));
  await page.getByRole("button", { name: /Activeren|Bevestigen/ }).click();
  await expect(page).toHaveURL(/\/beheer/);
  return sleutel;
}
