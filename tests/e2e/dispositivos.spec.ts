import { expect } from "@playwright/test";
import {
  addAuthenticator,
  enrolledDevice,
  expectConnected,
  holdActions,
  login,
  newLink,
  openSettings,
  syncPasskeys,
  test,
} from "./helpers";

test("cierra la sesión de otro dispositivo sin salir del propio", async ({ page, browser }) => {
  const first = await enrolledDevice(page);
  const context = await browser.newContext({
    userAgent: "Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 Version/26.0 Safari/605.1.15",
  });
  const other = await context.newPage();
  await syncPasskeys(first, await addAuthenticator(other));
  await other.goto("http://localhost:3100/entrar");
  await login(other);
  await expectConnected(other);

  await openSettings(page);
  await page.getByRole("link", { name: "Dispositivos conectados" }).click();
  await expect(page.getByRole("listitem")).toHaveCount(2);
  await expect(page.getByText("Este dispositivo", { exact: true })).toHaveCount(1);
  await expect(page.getByText("Último uso: hoy")).toBeVisible();

  const release = await holdActions(page);
  await page.getByRole("button", { name: "Cerrar sesión en Mac · Safari" }).click();
  await expect(page.getByRole("button", { name: "Cerrando sesión en Mac · Safari" })).toBeDisabled();
  await expect(page.getByText("Cerrando…")).toHaveCount(1);
  release();
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await other.goto("http://localhost:3100/");
  await expect(other).toHaveURL(/entrar/);
  await page.goto("/");
  await expectConnected(page);
});

test("cerrar el propio dispositivo lleva a la entrada", async ({ page }) => {
  await enrolledDevice(page);
  await page.goto("/dispositivos");
  await page.getByRole("listitem").getByRole("button").click();
  await expect(page).toHaveURL("/entrar");
});

test("sin sesión no se ven los dispositivos", async ({ page }) => {
  await newLink();
  await page.goto("/dispositivos");
  await expect(page).toHaveURL("/entrar");
});
