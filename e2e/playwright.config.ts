import { defineConfig, devices } from "@playwright/test";
import { execSync } from "child_process";

function resolveChromiumPath(): string {
  // Prefer an explicitly configured path (e.g. set in Replit environment secrets)
  if (process.env["CHROMIUM_PATH"]) {
    return process.env["CHROMIUM_PATH"];
  }
  // Fall back to whatever `chromium` resolves to on PATH (works on NixOS/Linux CI)
  try {
    const resolved = execSync("which chromium", { encoding: "utf8" }).trim();
    if (resolved) return resolved;
  } catch {
    // ignore — `which` not available or chromium not on PATH
  }
  throw new Error(
    "Could not find a Chromium executable. " +
      "Set the CHROMIUM_PATH environment variable to the path of the system Chromium binary."
  );
}

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  retries: 1,
  workers: 1,
  reporter: [["html", { open: "never" }], ["list"]],
  use: {
    baseURL: "http://localhost:80",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    launchOptions: {
      executablePath: resolveChromiumPath(),
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    },
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
