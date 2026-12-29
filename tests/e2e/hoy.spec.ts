import { expect, type Page } from "@playwright/test";
import {
  addAuthenticator,
  enrolledDevice,
  expectConnected,
  holdActions,
  login,
  syncPasskeys,
  test,
} from "./helpers";

// El servidor de pruebas está en el viernes 15 de enero de 2027.
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });
const expectSaved = (page: Page) => expect(page.getByRole("status")).toHaveText("Guardado");

test("marcar un entreno se ve al momento y queda guardado", async ({ page }) => {
  await enrolledDevice(page);
  await expect(page.getByRole("heading", { name: "Hoy", exact: true })).toBeVisible();
  const release = await holdActions(page);
  await button(page, "Musculación").click();
  await button(page, "Cardio").click();
  // Aún no ha respondido el servidor.
  await expect(button(page, "Musculación")).toHaveAttribute("aria-pressed", "true");
  await expect(button(page, "Musculación")).toContainText("1 de 3");
  await expect(page.getByRole("status")).toHaveText("Guardando…");
  release();
  await expectSaved(page);

  await page.reload();
  await expect(button(page, "Musculación")).toHaveAttribute("aria-pressed", "true");
  await expect(button(page, "Cardio")).toContainText("1 de 4");

  await button(page, "Cardio").click();
  await expectSaved(page);
  await page.reload();
  await expect(button(page, "Cardio")).toHaveAttribute("aria-pressed", "false");
});

test("suma minutos con toques seguidos y solo guarda una valoración de la comida", async ({ page }) => {
  await enrolledDevice(page);
  const more = button(page, "Añadir 15 minutos de Inglés");
  for (let i = 0; i < 4; i++) await more.click();
  await button(page, "Quitar 15 minutos de Inglés").click();
  await button(page, "Pésima").click();
  await button(page, "Perfecta").click();
  await expectSaved(page);

  await page.reload();
  await expect(page.getByText("45 de 150 min")).toBeVisible();
  await expect(page.getByText("1 de 6 días perfectos")).toBeVisible();
  await expect(button(page, "Pésima")).toHaveAttribute("aria-pressed", "false");
});

test("se puede rellenar un día pasado, pero no uno futuro", async ({ page }) => {
  await enrolledDevice(page);
  await expect(button(page, "sábado, 16 de enero")).toBeDisabled();
  await button(page, "miércoles, 13 de enero").click();
  await expect(page.getByRole("heading", { name: "Miércoles" })).toBeVisible();
  await button(page, "Musculación").click();
  await expectSaved(page);
  await button(page, "viernes, 15 de enero").click();
  await expect(button(page, "Musculación")).toHaveAttribute("aria-pressed", "false");
  await expect(button(page, "Musculación")).toContainText("1 de 3");

  // Hasta la semana del 1 de enero, y no más atrás.
  const previous = page.getByRole("link", { name: "Semana anterior" });
  await expect(page.getByRole("link", { name: "Semana siguiente" })).toHaveCount(0);
  await previous.click();
  await expect(button(page, "lunes, 4 de enero")).toHaveAttribute("aria-pressed", "true");
  await expect(button(page, "Musculación")).toContainText("0 de 3");
  await previous.click();
  await expect(button(page, "jueves, 31 de diciembre")).toBeDisabled();
  await expect(previous).toHaveCount(0);
  await expect(button(page, "viernes, 1 de enero")).toHaveAttribute("aria-pressed", "true");
  await expect(button(page, "Musculación")).toBeEnabled();
});

test("si no se puede guardar, avisa y vuelve a lo que había", async ({ page }) => {
  await enrolledDevice(page);
  await page.route("**/*", (route) =>
    route.request().method() === "POST" ? route.abort() : route.continue(),
  );
  await button(page, "Musculación").click();
  await expect(page.getByRole("status")).toHaveText("No se ha guardado");
  await expect(button(page, "Musculación")).toHaveAttribute("aria-pressed", "false");
});

test("al volver a la app aparece lo registrado en otro dispositivo", async ({ page, browser }) => {
  const mac = await enrolledDevice(page);
  const iphone = await (await browser.newContext()).newPage();
  await syncPasskeys(mac, await addAuthenticator(iphone));
  await iphone.goto("http://localhost:3100/entrar");
  await login(iphone);
  await expectConnected(iphone);
  await button(iphone, "Cardio").click();
  await expectSaved(iphone);

  await expect(button(page, "Cardio")).toHaveAttribute("aria-pressed", "false");
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(button(page, "Cardio")).toHaveAttribute("aria-pressed", "true");
});

test("el fondo cubre la página entera, también detrás de las barras de Safari", async ({ page }) => {
  await enrolledDevice(page);
  const { background, content } = await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    const { top, height } = document.querySelector(".bg-aurora")!.getBoundingClientRect();
    return {
      background: [Math.round(top + window.scrollY), Math.round(height)],
      content: [0, document.documentElement.scrollHeight],
    };
  });
  expect(background).toEqual(content);
});
