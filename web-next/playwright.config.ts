import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  use: {
    ...devices["Pixel 7"],
    baseURL: "http://127.0.0.1:3214",
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    },
  },
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3214",
    port: 3214,
    env: { NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: "playwright-stub" },
    timeout: 60_000,
  },
});
