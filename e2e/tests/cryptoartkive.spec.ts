/**
 * CryptoArtkive End-to-End Test Suite
 *
 * Covers all major user flows:
 *  - Public pages (smoke test)
 *  - Partner application form + verification in admin panel
 *  - Admin panel (tabs + application listing)
 *  - Org dashboard, collection, artifact detail
 *  - Loans (public + curator "Initiate Loan" CTA)
 *  - Fundraising (public lock + curator "New Campaign" CTA)
 *  - Store
 *  - Account auth flow (login prompt → logged-in state)
 *  - API health checks
 *  - Onboard multi-step form
 */

import { test, expect, type Page, request as playwrightRequest } from "@playwright/test";

const ADMIN_KEY = process.env["CURATOR_API_KEY"];
const DEMO_EMAIL = process.env["E2E_DEMO_EMAIL"] ?? "demo-admin@cryptoartkive.io";
const DEMO_PASSWORD = process.env["CURATOR_PASSWORD"];
const API_BASE = "http://localhost:8080";
const ORG_SLUG = "demo";

if (!ADMIN_KEY) {
  throw new Error("CURATOR_API_KEY environment variable is required to run e2e tests");
}
if (!DEMO_PASSWORD) {
  throw new Error("CURATOR_PASSWORD environment variable is required to run e2e tests");
}

/**
 * Inject curator credentials into localStorage so the React auth context
 * recognises the session as a curator on subsequent page loads.
 */
async function loginAsCurator(page: Page) {
  await page.context().addInitScript(
    ([slug, key]) => {
      localStorage.setItem(`curator_role_${slug}`, "curator");
      localStorage.setItem(`curator_key_${slug}`, key as string);
    },
    [ORG_SLUG, ADMIN_KEY] as [string, string]
  );
}

// ---------------------------------------------------------------------------
// 1. Public pages smoke test
// ---------------------------------------------------------------------------
test.describe("Public pages smoke test", () => {
  const publicPages = [
    { path: "/", check: "CryptoArtkive" },
    { path: "/about", check: null },
    { path: "/guide", check: null },
    { path: "/terms", check: null },
    { path: "/legal", check: null },
    { path: "/video", check: null },
  ];

  for (const { path, check } of publicPages) {
    test(`${path} renders without error`, async ({ page }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (err) => pageErrors.push(err.message));

      await page.goto(path);
      await page.waitForLoadState("networkidle");

      await expect(page.locator("body")).not.toBeEmpty();
      if (check) {
        await expect(page.locator("body")).toContainText(check);
      }
      const errorBanners = page.locator('[data-testid="error"], .error-boundary');
      await expect(errorBanners).toHaveCount(0);

      expect(pageErrors, `Unexpected JS errors on ${path}: ${pageErrors.join("; ")}`).toHaveLength(0);
    });
  }

  test("landing page 'Partner With Us' CTAs navigate to /partner", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const partnerLinks = page.locator('a[href*="/partner"]').filter({ hasText: /Partner With Us/i });
    const count = await partnerLinks.count();
    expect(count).toBeGreaterThanOrEqual(3);

    // Verify all href attributes point to /partner
    for (let i = 0; i < count; i++) {
      const href = await partnerLinks.nth(i).getAttribute("href");
      expect(href).toMatch(/\/partner/);
    }

    // Click the first CTA and assert navigation lands on the partner page
    await partnerLinks.first().click();
    await page.waitForLoadState("networkidle");
    expect(page.url()).toMatch(/\/partner/);
    await expect(page.locator("h1, h2").filter({ hasText: /Partner With Us/i })).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 2. Partner application form + admin verification
// ---------------------------------------------------------------------------

// Generate a unique sentinel so we can find this exact application in the admin panel.
const PARTNER_ORG_NAME = `E2E Test Museum ${Date.now()}`;

test.describe("Partner application form", () => {
  test("form renders and submits successfully", async ({ page }) => {
    await page.goto("/partner");
    await page.waitForLoadState("networkidle");

    await expect(page.locator("h1, h2").filter({ hasText: /Partner With Us/i })).toBeVisible();

    await page.fill(
      'input[placeholder*="Smithsonian"], input[name*="orgName"], input[placeholder*="museum"], input[type="text"]:first-of-type',
      PARTNER_ORG_NAME
    );
    await page.locator("select").first().selectOption("museum");

    const descriptionArea = page.locator("textarea").first();
    await descriptionArea.fill(
      "This is a test collection submitted via automated Playwright e2e tests. The collection holds historical paintings from the 18th century."
    );

    const contactNameInput = page.locator('input[placeholder*="Jane"], input[placeholder*="Name"]').first();
    await contactNameInput.fill("Jane E2E Tester");

    const emailInput = page.locator('input[type="email"]').first();
    await emailInput.fill("jane-e2e@testmuseum-playwright.org");

    await page.click('button[type="submit"]');

    await expect(page.locator("h1, h2").filter({ hasText: /Application Received/i })).toBeVisible({ timeout: 15_000 });
  });
});

// ---------------------------------------------------------------------------
// 3. Admin panel — tabs render and submitted application is listed
// ---------------------------------------------------------------------------
test.describe("Admin panel", () => {
  test("both tabs render", async ({ page }) => {
    await page.goto("/admin");
    await page.waitForLoadState("networkidle");

    await expect(page.locator("h1").filter({ hasText: /Admin Panel/i })).toBeVisible();

    const partnershipTab = page.locator("button").filter({ hasText: /Partnership Applications/i });
    const createOrgTab = page.locator("button").filter({ hasText: /Create Organisation/i });
    await expect(partnershipTab).toBeVisible();
    await expect(createOrgTab).toBeVisible();

    // Create Organisation tab has the expected form fields
    await createOrgTab.click();
    await expect(page.locator('input[placeholder*="metropolitan"]')).toBeVisible();
    await expect(page.locator("button").filter({ hasText: /Create Organisation/i }).last()).toBeVisible();
  });

  test("admin key unlocks application list and submitted application is visible", async ({ page }) => {
    await page.goto("/admin");
    await page.waitForLoadState("networkidle");

    await page.locator("button").filter({ hasText: /Partnership Applications/i }).click();
    await expect(page.locator("body")).toContainText(/Enter your admin key/i);

    const adminKeyInput = page.locator('input[type="password"]').first();
    await adminKeyInput.fill(ADMIN_KEY as string);

    // The application we submitted in the previous test should appear once the
    // admin key is accepted and the list is fetched. Use a deterministic wait
    // instead of a fixed sleep so the test self-heals under varying load.
    await expect(page.locator("body")).toContainText(PARTNER_ORG_NAME, { timeout: 12_000 });
  });
});

// ---------------------------------------------------------------------------
// 4. Org dashboard, collection, artifact detail
// ---------------------------------------------------------------------------
test.describe("Org dashboard and collection", () => {
  test("dashboard loads with collection stats", async ({ page }) => {
    await page.goto(`/${ORG_SLUG}/dashboard`);
    await page.waitForLoadState("networkidle");

    await expect(page.locator("h1").filter({ hasText: /Dashboard/i })).toBeVisible({ timeout: 15_000 });

    const statCard = page.locator("text=Artifacts Registered, text=Tokens Minted, text=Provenance Events").first();
    await expect(statCard.or(page.locator(".text-3xl").first())).toBeVisible({ timeout: 15_000 });
  });

  test("collection lists artifacts and clicking opens artifact detail", async ({ page }) => {
    await page.goto(`/${ORG_SLUG}/collection`);
    await page.waitForLoadState("networkidle");

    await expect(page.locator("h1").filter({ hasText: /The Collection/i })).toBeVisible();

    const firstArtifact = page.locator(`a[href*="/artifact/"]`).first();
    await expect(firstArtifact).toBeVisible({ timeout: 15_000 });

    const href = await firstArtifact.getAttribute("href");
    expect(href).toMatch(/\/artifact\/\d+/);

    await firstArtifact.click();
    await page.waitForLoadState("networkidle");

    expect(page.url()).toMatch(new RegExp(`/${ORG_SLUG}/artifact/\\d+`));
    await expect(page.locator("body")).not.toBeEmpty();
  });
});

// ---------------------------------------------------------------------------
// 5. Loans — public view + curator "Initiate Loan" CTA
// ---------------------------------------------------------------------------
test.describe("Loans page", () => {
  test("loan registry renders for non-curator (no Initiate Loan button)", async ({ page }) => {
    await page.goto(`/${ORG_SLUG}/loans`);
    await page.waitForLoadState("networkidle");

    await expect(page.locator("h1").filter({ hasText: /Loan Registry/i })).toBeVisible();

    const hasLoans = (await page.locator("table").count()) > 0;
    const hasEmptyState = (await page.locator("text=No active or historical loans").count()) > 0;
    expect(hasLoans || hasEmptyState).toBe(true);

    // Unauthenticated users must NOT see the curator-only CTA
    const initiateButton = page.locator("a, button").filter({ hasText: /Initiate Loan/i });
    await expect(initiateButton).toHaveCount(0);
  });

  test("curator sees Initiate Loan button and can navigate to new loan form", async ({ page }) => {
    await loginAsCurator(page);
    await page.goto(`/${ORG_SLUG}/loans`);
    await page.waitForLoadState("networkidle");

    await expect(page.locator("h1").filter({ hasText: /Loan Registry/i })).toBeVisible();

    // Curator must see the "Initiate Loan" CTA
    const initiateButton = page.locator("a, button").filter({ hasText: /Initiate Loan/i }).first();
    await expect(initiateButton).toBeVisible({ timeout: 15_000 });

    // Clicking it should navigate to /loans/new (path relative to org slug)
    await initiateButton.click();
    await page.waitForLoadState("networkidle");

    expect(page.url()).toMatch(new RegExp(`/${ORG_SLUG}/loans/new`));
    await expect(page.locator("body")).not.toBeEmpty();
  });
});

// ---------------------------------------------------------------------------
// 6. Fundraising and Store — public lock + curator "New Campaign" CTA
// ---------------------------------------------------------------------------
test.describe("Fundraising and Store", () => {
  test("fundraising page shows curator-access guard for non-curator", async ({ page }) => {
    await page.goto(`/${ORG_SLUG}/fundraising`);
    await page.waitForLoadState("networkidle");

    await expect(page.locator("h1").filter({ hasText: /Fundraising/i })).toBeVisible();
    await expect(page.locator("body")).toContainText(/Curator Access Required/i);
  });

  test("curator sees New Fundraiser button and clicking navigates to creation route", async ({ page }) => {
    await loginAsCurator(page);
    await page.goto(`/${ORG_SLUG}/fundraising`);
    await page.waitForLoadState("networkidle");

    // Curator must NOT see the access-denied guard
    await expect(page.locator("body")).not.toContainText(/Curator Access Required/i);

    // The campaigns list view with the "New Fundraiser" button should be rendered.
    // The button appears in the header and/or in the empty-state panel.
    const newFundraiserButton = page
      .locator("button")
      .filter({ hasText: /New Fundraiser/i })
      .first();
    await expect(newFundraiserButton).toBeVisible({ timeout: 15_000 });

    // Click the button and assert navigation to the creation route
    await newFundraiserButton.click();
    await page.waitForLoadState("networkidle");
    expect(page.url()).toMatch(new RegExp(`/${ORG_SLUG}/fundraising/new`));
    await expect(page.locator("body")).not.toBeEmpty();
  });

  test("store page renders without error", async ({ page }) => {
    await page.goto(`/${ORG_SLUG}/store`);
    await page.waitForLoadState("networkidle");

    await expect(page.locator("h1").filter({ hasText: /NFT Store/i })).toBeVisible();
    await expect(page.locator("body")).not.toBeEmpty();
  });
});

// ---------------------------------------------------------------------------
// 7. Account auth flow
// ---------------------------------------------------------------------------
test.describe("Account auth flow", () => {
  test("login prompt renders when not authenticated", async ({ page }) => {
    await page.goto(`/${ORG_SLUG}/account`);
    await page.waitForLoadState("networkidle");

    await expect(page.locator("h1").filter({ hasText: /Sign in/i })).toBeVisible();
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test("login with demo credentials shows account dashboard", async ({ page }) => {
    await page.goto(`/${ORG_SLUG}/account`);
    await page.waitForLoadState("networkidle");

    await page.fill('input[type="email"]', DEMO_EMAIL);
    await page.fill('input[type="password"]', DEMO_PASSWORD as string);
    await page.click('button[type="submit"]');

    await expect(page.locator("h1").filter({ hasText: /My Account/i })).toBeVisible({ timeout: 15_000 });

    await expect(page.locator("button, [role='tab']").filter({ hasText: /Profile/i })).toBeVisible();
    await expect(page.locator("button, [role='tab']").filter({ hasText: /Password/i })).toBeVisible();
    await expect(page.locator("button, [role='tab']").filter({ hasText: /Team/i })).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 8. API health checks
// ---------------------------------------------------------------------------
test.describe("API health checks", () => {
  test("GET /api/orgs returns demo org", async () => {
    const ctx = await playwrightRequest.newContext({ baseURL: API_BASE });
    const res = await ctx.get("/api/orgs");
    expect(res.status()).toBe(200);
    const body = (await res.json()) as { orgs: Array<{ slug: string }> };
    expect(body.orgs).toBeDefined();
    const demoOrg = body.orgs.find((o) => o.slug === ORG_SLUG);
    expect(demoOrg).toBeDefined();
    await ctx.dispose();
  });

  test("GET /api/artifacts with x-org-slug: demo returns non-empty list", async () => {
    const ctx = await playwrightRequest.newContext({ baseURL: API_BASE });
    const res = await ctx.get("/api/artifacts", {
      headers: { "x-org-slug": ORG_SLUG },
    });
    expect(res.status()).toBe(200);
    const body = (await res.json()) as { artifacts: unknown[] };
    expect(body.artifacts).toBeDefined();
    expect(body.artifacts.length).toBeGreaterThan(0);
    await ctx.dispose();
  });

  test("POST /api/partner/apply with valid data returns 201", async () => {
    const ctx = await playwrightRequest.newContext({ baseURL: API_BASE });
    const res = await ctx.post("/api/partner/apply", {
      data: {
        orgName: `API Health Check Museum ${Date.now()}`,
        orgType: "museum",
        contactName: "API Tester",
        contactEmail: `api-hc-${Date.now()}@example.com`,
        description: "A synthetic application submitted by the automated API health check test suite.",
      },
    });
    expect(res.status()).toBe(201);
    const body = (await res.json()) as { id: number; status: string };
    expect(body.id).toBeDefined();
    expect(body.status).toBe("pending");
    await ctx.dispose();
  });
});

// ---------------------------------------------------------------------------
// 9. Onboard multi-step form
// ---------------------------------------------------------------------------
test.describe("Onboard form", () => {
  test("multi-step form renders and step navigation works", async ({ page }) => {
    await page.goto("/onboard");
    await page.waitForLoadState("networkidle");

    await expect(page.locator("body")).toContainText(/Partner Onboarding|Set up your institution/i);

    const nameInput = page.locator('input[placeholder*="Metropolitan"], input[placeholder*="institution"]').first();
    await nameInput.fill("Test Gallery Onboard E2E");

    const continueBtn = page.locator("button").filter({ hasText: /Continue/i });
    await expect(continueBtn).toBeEnabled({ timeout: 5_000 });
    await continueBtn.click();

    await expect(page.locator("body")).toContainText(/Administrator Account|Full Name|Email/i);
  });
});
