import { expect, type Page } from "@playwright/test";
import { enrolledDevice, test } from "./helpers";

// El servidor de pruebas está en el viernes 15 de enero de 2027.
const button = (page: Page, name: string) => page.getByRole("button", { name });
const link = (page: Page, name: string) => page.getByRole("link", { name, exact: true });
const expectSaved = (page: Page) => expect(page.getByRole("status")).toHaveText("Guardado");
const rings = (page: Page) => page.getByRole("region", { name: "Resumen de la semana" });
const area = (page: Page, name: string) => page.getByRole("region", { name, exact: true });

test("resume la semana y la compara con la anterior hasta el mismo día", async ({ page }) => {
  await enrolledDevice(page);
  await link(page, "Semana anterior").click();
  await expect(button(page, "lunes, 4 de enero")).toHaveAttribute("aria-pressed", "true");
  await button(page, "Musculación").click();
  await button(page, "sábado, 9 de enero").click();
  await button(page, "Cardio").click();
  await expectSaved(page);
  await link(page, "Semana siguiente").click();
  await expect(button(page, "viernes, 15 de enero")).toHaveAttribute("aria-pressed", "true");
  await button(page, "Musculación").click();
  await button(page, "Cardio").click();
  await expectSaved(page);

  await link(page, "Semana").click();
  await expect(page.getByRole("heading", { name: "Semana", exact: true })).toBeVisible();
  await expect(page.getByText("Del 11 al 17 de enero")).toBeVisible();
  // El cardio del sábado pasado aún no cuenta: es viernes.
  await expect(rings(page)).toContainText("Físico19 %8 puntos más");
  await expect(rings(page)).toContainText("Aprendizaje0 %Igual");
  await expect(area(page, "Físico")).toContainText("Musculación1 de 3Días: viernes");

  await link(page, "Semana anterior").click();
  await expect(page.getByText("Del 4 al 10 de enero")).toBeVisible();
  await expect(area(page, "Físico")).toContainText("Cardio1 de 4Días: sábado");
  await link(page, "Semana anterior").click();
  await expect(page.getByText("Del 28 de diciembre al 3 de enero")).toBeVisible();
  await expect(page.getByText(/^Comparado/)).toHaveCount(0);
  await expect(link(page, "Semana anterior")).toHaveCount(0);
});

test("enseña el peso del fin de semana y lo gastado", async ({ page }) => {
  await enrolledDevice(page);
  await page.goto("/?dia=2027-01-10");
  await button(page, "Apuntar peso").click();
  await page.getByLabel("Peso en kilos").fill("80,4");
  await button(page, "Guardar").click();
  await expect(page.getByRole("heading", { name: "Peso: 80,4 kg" })).toBeVisible();
  await button(page, "Añadir gasto").click();
  await page.getByLabel("Importe en euros").fill("20");
  await button(page, "Guardar").click();
  await expect(page.getByRole("heading", { name: "Gastos: 20 €" })).toBeVisible();

  await page.goto("/semana?semana=2027-01-04");
  const figures = area(page, "Peso y gastos");
  await expect(figures).toContainText("80,4 kgTu primer registro");
  await expect(figures).toContainText("Gastado esta semana20 €");
  await expect(rings(page)).toContainText("Gastos5 %");
  await page.goto("/semana");
  await expect(figures).toContainText("PesoSin apuntar");
  await expect(figures).toContainText("Gastado esta semana0 €");
});

test("una semana acabada se revisa, y el proyecto elegido sale en la siguiente", async ({ page }) => {
  await enrolledDevice(page);
  await link(page, "Semana").click();
  await expect(page.getByText("Del 11 al 17 de enero")).toBeVisible();
  // Es viernes: la de esta semana aún no se puede revisar.
  await expect(page.getByRole("heading", { name: "Revisión" })).toHaveCount(0);

  await link(page, "Semana anterior").click();
  await page.getByLabel("Qué fue bien").fill("Entrené tres días");
  await page.getByLabel("Proyecto principal").fill("Portfolio");
  // Sin conexión avisa y conserva lo escrito.
  await page.route("**/*", (route) =>
    route.request().method() === "POST" ? route.abort() : route.continue(),
  );
  await button(page, "Guardar").click();
  await expect(page.getByText("No se ha guardado.")).toBeVisible();
  await expect(page.getByLabel("Qué fue bien")).toHaveValue("Entrené tres días");
  await page.unroute("**/*");
  await button(page, "Guardar").click();
  await expect(page.getByText("Revisión guardada")).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Qué fue bien")).toHaveValue("Entrené tres días");
  await link(page, "Semana siguiente").click();
  await expect(page.getByText("Del 11 al 17 de enero")).toBeVisible();
  await expect(page.getByText("Portfolio")).toBeVisible();
});
