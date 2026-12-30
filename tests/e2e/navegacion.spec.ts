import { expect, type Page } from "@playwright/test";
import { enrolledDevice, openSettings, test } from "./helpers";

const tab = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Pantallas" }).getByRole("link", { name });

test("las pestañas se abren sin esperar al servidor", async ({ page }) => {
  await enrolledDevice(page);
  await page.waitForLoadState("networkidle");
  await page.context().setOffline(true);
  await tab(page, "Año").click();
  await expect(page.getByRole("heading", { name: "Enero", exact: true })).toBeVisible();
});

test("una pestaña ya cargada enseña lo último que se ha apuntado", async ({ page }) => {
  await enrolledDevice(page);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Musculación" }).click();
  await expect(page.getByRole("status")).toHaveText("Guardado");
  await tab(page, "Año").click();
  await expect(page.getByRole("button", { name: "viernes, 15 de enero: Físico" })).toBeVisible();

  await page.waitForLoadState("networkidle");
  await tab(page, "Hoy").click();
  await page.getByRole("button", { name: "Musculación" }).click();
  await expect(page.getByRole("status")).toHaveText("Guardado");
  await tab(page, "Año").click();
  await expect(page.getByRole("button", { name: "viernes, 15 de enero: nada apuntado" })).toBeVisible();
});

test("quien pide menos movimiento no ve animaciones", async ({ page }) => {
  const animations = () =>
    page.evaluate(() =>
      [".animate-enter", ".animate-ring"].map(
        (selector) => getComputedStyle(document.querySelector(selector)!).animationName,
      ),
    );
  await enrolledDevice(page);
  await page.getByRole("button", { name: "Musculación" }).click();
  expect(await animations()).toEqual(["enter", "ring"]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await animations()).toEqual(["none", "none"]);
  await openSettings(page);
  await expect(page.getByRole("heading", { name: "Ajustes", exact: true })).toBeVisible();
});
