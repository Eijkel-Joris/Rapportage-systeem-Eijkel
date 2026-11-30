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
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    timezoneId: "Europe/Amsterdam",
    // Optioneel: vaste browser (bijv. in CI-containers met een voorgeïnstalleerde Chromium).
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    // Productiebuild: de service worker (offline) is alleen in productie actief.
    command: process.env.E2E_DEV ? "pnpm dev" : "pnpm build && pnpm start",
    url: "http://localhost:3000/inloggen",
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
});
