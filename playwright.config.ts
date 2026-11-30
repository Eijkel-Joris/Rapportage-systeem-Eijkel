import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:3000",
    locale: "nl-NL",
    timezoneId: "Europe/Amsterdam",
    // Optioneel: vaste browser (bijv. in CI-containers met een voorgeïnstalleerde Chromium).
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /veld\./ },
    { name: "telefoon", use: { ...devices["Pixel 7"] }, testMatch: /veld\./ },
  ],
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3000/inloggen",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
