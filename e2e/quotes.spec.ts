import { test, expect } from "@playwright/test";

test("owner can create and send a quote, client can accept it", async ({
  page,
  browser,
}) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("owner@casinoparty.test");
  await page.getByLabel("Password").fill("owner12345");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/owner$/);

  await page.goto("/owner/quotes/new");
  await page.getByLabel("Client name").fill("E2E Client");
  await page.getByLabel("Client email").fill("e2e-client@example.com");
  await page
    .locator('input[name="lineItems[0].description"]')
    .fill("Blackjack table, 4 hrs");
  await page.locator('input[name="lineItems[0].unitPrice"]').fill("450");
  await page.getByRole("button", { name: "Create quote" }).click();

  await expect(page.getByRole("heading", { name: "E2E Client" })).toBeVisible();
  await expect(page.getByText("Total: $450.00", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Send to client" }).click();
  const publicUrl = (await page.locator("p.break-all").innerText()).trim();
  expect(publicUrl).toContain("/quotes/");

  const clientContext = await browser.newContext();
  const clientPage = await clientContext.newPage();
  await clientPage.goto(publicUrl);

  await expect(clientPage.getByText("E2E Client")).toBeVisible();
  await expect(
    clientPage.getByText("Total: $450.00", { exact: true })
  ).toBeVisible();

  await clientPage.getByRole("button", { name: "Accept quote" }).click();
  await expect(
    clientPage.getByText("you've accepted this quote", { exact: false })
  ).toBeVisible();

  await page.reload();
  await expect(page.getByText("ACCEPTED")).toBeVisible();
});
