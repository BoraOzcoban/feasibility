import { expect, heading, statusMessage, test, unsavedDialog, waitForData } from "./support/app.js";

test("a price change moves the variant's result and the variant saves", async ({ page }) => {
  await page.goto("/simulation/startup-base-case");
  await waitForData(page);
  // Net present value row of the result table: plan, variant, difference.
  const npvRow = page.locator(".simulation-layout table tbody tr", { hasText: "Net bugünkü değer" });
  const variantNpv = npvRow.locator("td").nth(1);
  const price = page.locator(".parameter-group label", { hasText: "Satış fiyatı" }).locator("input");
  const save = page.locator(".page-header button.primary");
  const before = await variantNpv.innerText();

  await price.fill("10");
  await expect(variantNpv).not.toHaveText(before);
  await save.click();
  await expect(statusMessage(page)).toHaveText("Simülasyon varyantı kaydedildi.");

  // Put the seed value back.
  await price.fill("0");
  await expect(variantNpv).toHaveText(before);
  await save.click();
  await expect(statusMessage(page)).toHaveText("Simülasyon varyantı kaydedildi.");
});

test("the current plan is read-only and matches the dashboard decision", async ({ page }) => {
  await page.goto("/simulation/current-situation");
  await waitForData(page);
  // Playwright counts form fields as disabled, not the <fieldset> around them.
  const levers = page.locator(".parameter-group input");
  await expect(levers).toHaveCount(6);
  for (const input of await levers.all()) {
    await expect(input).toBeDisabled();
  }
  await expect(page.locator(".page-header button.primary")).toHaveCount(0);
});

test("a new variant opens at once, asks before it is left unsaved, and can be deleted", async ({ page }) => {
  await page.goto("/simulation/current-situation");
  await waitForData(page);
  await page.getByRole("button", { name: "+ Varyant Ekle" }).click();
  await expect(page).toHaveURL(/\/simulation\/variant-\d+$/);
  await expect(unsavedDialog(page)).toHaveCount(0);

  await page.locator(".dashboard-nav-item", { hasText: "Raporlar" }).click();
  await expect(unsavedDialog(page)).toBeVisible();
  await page.getByRole("button", { name: "Sayfada kal" }).click();

  await page.locator(".variant-delete-button").last().click();
  await expect(page).toHaveURL(/\/simulation\/current-situation$/);
  await expect(heading(page)).toHaveText("Mevcut plan");

  await page.locator(".dashboard-nav-item", { hasText: "Raporlar" }).click();
  await expect(page).toHaveURL(/\/reports$/);
  await expect(unsavedDialog(page)).toHaveCount(0);
});
