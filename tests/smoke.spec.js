import { test, expect } from "@playwright/test";

/**
 * End-to-end smoke test against the built site (see playwright.config.js).
 *
 * It exists to catch the failures unit tests cannot see: a chunk that fails to
 * load after code-splitting, a modal that traps focus wrong, a layout that
 * overflows a phone, a console error on the happy path.
 */

/** Collect anything the page throws while the test runs. */
function watchErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("loads the case file without a single console or page error", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("JYOTI");
  await expect(page.locator("#case-file")).toBeAttached();
  expect(errors).toEqual([]);
});

test("the hero button celebrates and carries you to the case file", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /UNLOCK THE CHAOS/ }).click();
  await expect(page.locator(".unlock-toast")).toContainText("Access granted");
  await expect(page.locator("#case-file")).toBeInViewport();
});

test("the roast generator advances its case number", async ({ page }) => {
  await page.goto("/");
  const counter = page.locator(".roast-top span").last();
  await expect(counter).toHaveText("CASE NO. 01");
  await page.getByRole("button", { name: /ROAST HER AGAIN/ }).click();
  await expect(counter).toHaveText("CASE NO. 02");
});

test("the sound toggle reports its state honestly", async ({ page }) => {
  await page.goto("/");
  const toggle = page.getByRole("button", { name: /sound effects/ });
  await expect(toggle).toHaveAttribute("aria-label", "Mute sound effects");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-label", "Unmute sound effects");
});

test("the cake blows out and relights", async ({ page }) => {
  await page.goto("/");
  // The heading button and the cake itself share a label, so target the cake.
  const cake = page.locator(".cake-visual");
  await cake.click();
  await expect(cake).toHaveAttribute("aria-label", "Relight the candles");
  await expect(page.locator(".cake-hint")).toContainText("WISH ACCEPTED");
});

test("the letter opens and closes", async ({ page }) => {
  await page.goto("/");
  const envelope = page.locator(".envelope");
  await expect(envelope).toHaveAttribute("aria-expanded", "false");
  await envelope.click();
  await expect(envelope).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator(".letter-message")).toContainText("Dear Jyoti");
  await page.getByRole("button", { name: "Close letter" }).click();
  await expect(page.locator(".letter-message")).toHaveCount(0);
});

test("the letter message types out with typewriter effect", async ({ page }) => {
  test.setTimeout(90000);
  await page.goto("/");
  await page.locator(".envelope").click();
  // Wait for the typewriter to finish all paragraphs (~1000 chars at 35ms + pauses)
  await expect.poll(() => page.locator(".letter-message").textContent(), { timeout: 60000 }).toContain(
    "With affection and endless leg-pulling, Ankar"
  );
  const message = page.locator(".letter-message");
  await expect(message).toContainText("Dear Jyoti");
  // Cursor should not be present after typing completes
  await expect(page.locator(".typewriter-cursor")).toHaveCount(0);
});

test("the height verdict follows the slider", async ({ page }) => {
  await page.goto("/");
  // Drive the number field rather than the range input: React's value tracker
  // swallows a synthetic `input` event on a range, so that path is a false
  // negative, not a real user flow.
  const field = page.getByLabel("Jyoti's height in cm");
  await field.fill("205");
  await field.press("Enter");
  await expect(page.locator(".height-results")).toContainText("At 205 cm");
  await expect(page.locator(".height-results .height-badge")).toHaveText("CERTIFIED SKY GIANT");
});

test("the certificate modal opens from a lazily-loaded chunk and restores focus", async ({
  page,
}) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Generate birthday certificate" });
  await trigger.scrollIntoViewIfNeeded();
  await trigger.click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Official Birthday Certificate");
  // The canvas actually rendered — a blank preview would still be "visible".
  const preview = page.locator(".certificate-preview-img");
  await expect(preview).toBeVisible();
  await expect.poll(() => preview.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  // The page behind a modal must not stay reachable.
  await expect(page.locator(".site-shell")).toHaveAttribute("aria-hidden", "true");

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.locator(".site-shell")).not.toHaveAttribute("aria-hidden", "true");
  await expect(trigger).toBeFocused();
});

test("Sky Rise starts and its timer runs down", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start Sky Rise game" }).click();
  const timer = page.locator(".hga-timer");
  await expect(timer).toContainText(/2[0-9]s|1[0-9]s|30s/);
  // Balloons are spawned by the frame loop, so at least one must show up.
  await expect(page.locator(".hga-balloon").first()).toBeVisible({ timeout: 5_000 });
});

test("the page does not scroll sideways on a phone", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "only relevant on a phone-sized viewport");
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(overflow).toBeLessThanOrEqual(1);
});
