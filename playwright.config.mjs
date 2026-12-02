import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.mjs",
  timeout: 45000,
  use: {
    baseURL: "http://127.0.0.1:3055",
    viewport: { width: 390, height: 844 },
  },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3055",
    url: "http://127.0.0.1:3055",
    timeout: 45000,
  },
});
