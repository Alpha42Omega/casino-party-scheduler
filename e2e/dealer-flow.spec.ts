import { test, expect } from "@playwright/test";

test("dealer can register, verify, apply, and owner can approve", async ({
  browser,
}) => {
  const ownerContext = await browser.newContext();
  const ownerPage = await ownerContext.newPage();

  await ownerPage.goto("/login");
  await ownerPage.getByLabel("Email").fill("owner@casinoparty.test");
  await ownerPage.getByLabel("Password").fill("owner12345");
  await ownerPage.getByRole("button", { name: "Sign in" }).click();
  await expect(ownerPage).toHaveURL(/\/owner$/);

  await ownerPage.goto("/owner/events/new");
  await ownerPage.getByLabel("Event title").fill("Dealer Flow Event");
  await ownerPage.getByLabel("Location").fill("Venue X");
  await ownerPage.getByLabel("Date").fill("2026-12-21");
  await ownerPage.getByLabel("Start time").fill("18:00");
  await ownerPage.getByLabel("End time").fill("22:00");
  await ownerPage.locator('input[name="games[0].name"]').fill("Blackjack");
  await ownerPage.getByRole("button", { name: "Create event" }).click();
  await ownerPage.getByRole("button", { name: /Publish/ }).click();
  await expect(ownerPage.getByText("PUBLISHED")).toBeVisible();

  const dealerContext = await browser.newContext();
  const dealerPage = await dealerContext.newPage();
  const dealerEmail = `dealer-${Date.now()}@example.com`;

  await dealerPage.goto("/register");
  await dealerPage.getByLabel("Full name").fill("E2E Dealer");
  await dealerPage.getByLabel("Email").fill(dealerEmail);
  await dealerPage.getByLabel("Password").fill("dealerpass123");
  await dealerPage.getByRole("button", { name: "Create account" }).click();

  const verifyLink = await dealerPage
    .getByRole("link", { name: "click here to verify" })
    .getAttribute("href");
  expect(verifyLink).toBeTruthy();

  await dealerPage.goto(verifyLink!);
  await dealerPage.getByRole("button", { name: "Verify my email" }).click();
  await expect(dealerPage).toHaveURL(/\/login\?verified=1/);

  await dealerPage.getByLabel("Email").fill(dealerEmail);
  await dealerPage.getByLabel("Password").fill("dealerpass123");
  await dealerPage.getByRole("button", { name: "Sign in" }).click();
  await expect(dealerPage).toHaveURL(/\/dealer$/);

  await expect(dealerPage.getByText("Dealer Flow Event")).toBeVisible();
  await dealerPage.getByRole("button", { name: "Apply" }).click();
  await expect(dealerPage.getByText("Application pending")).toBeVisible();

  await ownerPage.reload();
  await expect(ownerPage.getByText("E2E Dealer")).toBeVisible();
  await ownerPage.getByRole("button", { name: "Approve" }).click();

  await expect(ownerPage.getByText("Confirmed dealers")).toBeVisible();
  await expect(
    ownerPage.getByText("E2E Dealer").first()
  ).toBeVisible();
});
