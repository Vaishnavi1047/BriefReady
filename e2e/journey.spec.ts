import { expect, test, type Page } from "@playwright/test";

const REQUEST =
  "Need a modern website for my bakery. 4 pages, online cake orders and a photo gallery. My cousin will send photos. Must be live before Diwali.";

async function check(page: Page, text: string) {
  await page.getByLabel("Client's message").fill(text);
  await page.getByRole("button", { name: "Check this message" }).click();
}

async function questionNumber(page: Page, label: string) {
  const row = page.locator("ol li", { hasText: label });
  return (await row.locator("span").first().innerText()).trim();
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("message to brief, start to finish", async ({ page }) => {
  await check(page, REQUEST);
  await expect(page.getByRole("heading", { name: /^Confirmed/ })).toBeVisible();

  await page.getByRole("tab", { name: /Questions/ }).click();
  await expect(page.locator("ol li")).toHaveCount(7);
  const n = await questionNumber(page, "Deadline");
  await page.getByLabel("Paste the client's reply").fill(`${n}. 20 October 2027`);
  await page.getByRole("button", { name: "Add this reply" }).click();
  await expect(page.getByText("1 field was confirmed from this reply.")).toBeVisible();

  await page.getByRole("tab", { name: "Brief" }).click();
  await expect(page.locator("li", { hasText: "Deadline" }).first()).toContainText("20 October 2027");
  await expect(page.locator("li", { hasText: "Budget" }).first()).toContainText("To be confirmed");
});

test("copied questions and brief reach the clipboard", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await check(page, REQUEST);
  await page.getByRole("tab", { name: /Questions/ }).click();
  await page.getByRole("button", { name: "Copy questions" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("before Diwali");

  await page.getByRole("tab", { name: "Brief" }).click();
  await page.getByRole("button", { name: "Copy brief" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("DELIVERABLES CHECKLIST");
});

test("bad input gets a clear message and keeps the text", async ({ page }) => {
  await page.getByRole("button", { name: "Check this message" }).click();
  await expect(page.getByText("Paste the client's message first.")).toBeVisible();

  await check(page, "hi how are you");
  await expect(page.getByText(/could not find any project details/)).toBeVisible();
  await expect(page.getByLabel("Client's message")).toHaveValue("hi how are you");

  await check(page, "a".repeat(6001));
  await expect(page.getByText(/keep the message under 6000/)).toBeVisible();

  await check(page, "Need a website <img src=x onerror=alert(1)> with a blog");
  await expect(page.getByText("<img src=x onerror=alert(1)>").first()).toBeVisible();

  await page.getByRole("tab", { name: /Questions/ }).click();
  await page.getByRole("button", { name: "Add this reply" }).click();
  await expect(page.getByText("Paste the client's reply first.")).toBeVisible();

  await page.getByRole("tab", { name: "Brief" }).click();
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("Write the detail you want to add.")).toBeVisible();
});

test("doing everything twice works", async ({ page }) => {
  for (let i = 0; i < 2; i++) {
    await check(page, "Build a modern website quickly");
    await expect(page.getByRole("tab", { name: /Review/ })).toBeVisible();
    await page.getByRole("tab", { name: /Questions/ }).click();
    await page.getByLabel("Paste the client's reply").fill("Budget is 40k");
    await page.getByRole("button", { name: "Add this reply" }).click();
    await expect(page.getByText("1 field was confirmed from this reply.")).toBeVisible();
    await page.getByLabel("Paste the client's reply").fill("Budget is 40k");
    await page.getByRole("button", { name: "Add this reply" }).click();
    await expect(page.getByText(/already added/)).toBeVisible();
    await page.getByRole("button", { name: "New message" }).click();
  }
});

test("edit, undo and reload", async ({ page }) => {
  await check(page, REQUEST);
  await page.getByRole("button", { name: "Edit Number of pages" }).click();
  await page.getByLabel("New text for Number of pages").fill("5 pages");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: /^Added by you/ })).toBeVisible();

  await page.reload();
  await expect(page.getByText("5 pages", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Remove Number of pages" }).click();
  await expect(page.getByText("5 pages", { exact: true })).toBeHidden();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("5 pages", { exact: true })).toBeVisible();
});

test("removing every line leaves a usable brief", async ({ page }) => {
  await check(page, "Need a landing page");
  await page.getByRole("tab", { name: "Brief" }).click();
  const buttons = page.getByRole("button", { name: /^Remove / });
  while (await buttons.count()) await buttons.first().click();
  await expect(page.getByText(/You removed every line/)).toBeVisible();
  await page.getByLabel("Detail to add").fill("Contact form");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("Added by you").first()).toBeVisible();
});

test("still works when the server cannot be reached", async ({ page }) => {
  await page.route("**/api/**", (r) => r.abort());
  await check(page, REQUEST);
  await expect(page.getByText(/could not reach the server/)).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Confirmed/ })).toBeVisible();
});

test("damaged saved data does not break the page", async ({ page }) => {
  await page.evaluate(() => localStorage.setItem("briefready:review", '{"items":"oops"}'));
  await page.reload();
  await expect(page.getByLabel("Client's message")).toBeVisible();
});

test("nothing is wider than the screen", async ({ page }) => {
  await check(page, `${REQUEST} ${"x".repeat(200)}`);
  for (const tab of [/Review/, /Questions/, "Brief"]) {
    await page.getByRole("tab", { name: tab }).click();
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(extra).toBeLessThanOrEqual(0);
  }
});
