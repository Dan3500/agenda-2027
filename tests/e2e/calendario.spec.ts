import { expect, type Page } from "@playwright/test";
import { enrolledDevice, test } from "./helpers";

// El servidor de pruebas está en el viernes 15 de enero de 2027.
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });
const link = (page: Page, name: string) => page.getByRole("link", { name, exact: true });
const expectSaved = (page: Page) => expect(page.getByRole("status")).toHaveText("Guardado");
const openCalendar = (page: Page) =>
  page.getByRole("navigation", { name: "Pantallas" }).getByRole("link", { name: "Año" }).click();

test("el mes enseña lo de cada día y lleva a editarlo", async ({ page }) => {
  await enrolledDevice(page);
  await button(page, "Musculación").click();
  await button(page, "Añadir 15 minutos de Inglés").click();
  await expectSaved(page);

  await openCalendar(page);
  await expect(page.getByRole("heading", { name: "Enero", exact: true })).toBeVisible();
  const today = button(page, "viernes, 15 de enero: Físico, Aprendizaje");
  await expect(today).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Inglés 15 min")).toBeVisible();
  await expect(button(page, /^sábado, 16 de enero/)).toBeDisabled();

  await button(page, "martes, 5 de enero: nada apuntado").click();
  await expect(page.getByText("Nada apuntado")).toHaveCount(3);
  await link(page, "Editar este día").click();
  await expect(page.getByRole("heading", { name: "Martes" })).toBeVisible();
  await button(page, "Perfecta").click();
  await expectSaved(page);

  await openCalendar(page);
  await button(page, "martes, 5 de enero: Físico").click();
  await expect(page.getByText("Nutrición perfecta")).toBeVisible();
});

test("se puede cambiar de mes, sin salirse del calendario", async ({ page }) => {
  await enrolledDevice(page);
  await openCalendar(page);
  await link(page, "Mes anterior").click();
  await expect(page.getByRole("heading", { name: "Diciembre", exact: true })).toBeVisible();
  await expect(link(page, "Mes anterior")).toHaveCount(0);
  await expect(button(page, /^domingo, 27 de diciembre/)).toBeDisabled();
  await expect(button(page, /^lunes, 28 de diciembre/)).toBeEnabled();

  // Un mes que no ha llegado se ve, pero no se puede tocar.
  await page.goto("/calendario?mes=2027-12");
  await expect(link(page, "Mes siguiente")).toHaveCount(0);
  await expect(button(page, /^miércoles, 1 de diciembre/)).toBeDisabled();
  await expect(link(page, "Editar este día")).toHaveCount(0);
});

test("el año resume los doce meses y abre cada uno", async ({ page }) => {
  await enrolledDevice(page);
  await button(page, "Musculación").click();
  await expectSaved(page);
  await openCalendar(page);
  await page.getByRole("navigation", { name: "Vista" }).getByRole("link", { name: "Año" }).click();
  await expect(page.getByRole("heading", { name: "2027" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Abrir / })).toHaveCount(12);
  await link(page, "Abrir febrero: 0 días con algo apuntado").click();
  await expect(page.getByRole("heading", { name: "Febrero", exact: true })).toBeVisible();
  await page.goBack();
  await link(page, "Abrir enero: 1 día con algo apuntado").click();
  await expect(page.getByRole("heading", { name: "Enero", exact: true })).toBeVisible();
});
