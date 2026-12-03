import { expect, test } from "@playwright/test";

test("dal titolo al primo dialogo", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });

  await page.goto("/");
  await page.getByRole("button", { name: "Nuova partita" }).click();
  await page.getByRole("button", { name: "Cominciamo" }).click();
  for (let i = 0; i < 6; i++) {
    await page.locator("label").first().click();
    await page.getByRole("button", { name: i === 5 ? "Fine" : "Avanti" }).click();
  }

  // In gioco: canvas Phaser + HUD.
  await expect(page.locator("canvas")).toHaveCount(1);
  await expect(page.getByRole("button", { name: /Telefono/ })).toBeVisible();

  // Il messaggio di benvenuto è arrivato sul telefono.
  await page.keyboard.press("t");
  await expect(page.getByRole("button", { name: /Mamma/ })).toBeVisible();
  await page.keyboard.press("Escape");

  // Avvia il dialogo col coinquilino tramite lo store e chiudilo dalla UI.
  await page.evaluate(async () => {
    const mod = await import(/* @vite-ignore */ `${location.origin}/src/store/gameStore.ts`);
    mod.useGameStore.getState().interact("coinquilino");
  });
  const dialogue = page.getByRole("dialog", { name: /Dialogo/ }).or(page.getByLabel(/Dialogo/));
  await expect(dialogue.first()).toBeVisible();
  await page.getByRole("button", { name: /Niente, a dopo/ }).click();
  await expect(page.getByRole("button", { name: /Niente, a dopo/ })).toHaveCount(0);

  // Il salvataggio sopravvive al ricaricamento.
  await page.reload();
  await expect(page.getByRole("button", { name: /Telefono/ })).toBeVisible();

  expect(errors).toEqual([]);
});
