import { test, expect } from "@playwright/test";

test("owner can log in, create an event, and publish it", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("owner@casinoparty.test");
  await page.getByLabel("Password").fill("owner12345");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/owner$/);

  await page.getByRole("link", { name: "+ New event" }).click();
  await expect(page).toHaveURL(/\/owner\/events\/new$/);

  await page.getByLabel("Event title").fill("E2E Test Event");
  await page.getByLabel("Location").fill("E2E Venue");
  await page.getByLabel("Date").fill("2026-12-20");
  await page.getByLabel("Start time").fill("18:00");
  await page.getByLabel("End time").fill("22:00");
  await page.locator('input[name="games[0].name"]').fill("Blackjack");

  await page.getByRole("button", { name: "Create event" }).click();

  await expect(
    page.getByRole("heading", { name: "E2E Test Event" })
  ).toBeVisible();
  await expect(page.getByText("DRAFT")).toBeVisible();

  await page.getByRole("button", { name: /Publish/ }).click();
  await expect(page.getByText("PUBLISHED")).toBeVisible();
});
