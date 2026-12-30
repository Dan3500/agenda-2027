import { expect, type Page } from "@playwright/test";
import { enrolledDevice, test } from "./helpers";

// El servidor de pruebas está en el viernes 15 de enero de 2027.
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const expectSaved = (page: Page) => expect(page.getByRole("status")).toHaveText("Guardado");

async function fill(page: Page, action: string, label: string, value: string) {
  await button(page, action).click();
  await page.getByLabel(label).fill(value);
  await button(page, "Guardar").click();
}

test("apunta gastos, avisa si te pasas y deja borrarlos", async ({ page }) => {
  await enrolledDevice(page);
  await expect(page.getByText("Te quedan 400 € de 400 €")).toBeVisible();
  await button(page, "Añadir gasto").click();
  await page.getByLabel("Importe en euros").fill("12,50");
  await page.getByLabel("En qué (opcional)").fill("Cena");
  await button(page, "Guardar").click();
  await expect(page.getByRole("heading", { name: "Gastos: 12,50 €" })).toBeVisible();
  await expect(page.getByText("Te quedan 387,50 € de 400 €")).toBeVisible();
  const ring = page.getByRole("region", { name: "Resumen de la semana" });
  await expect(ring).toContainText("Gastos3 %");
  await expectSaved(page);

  await fill(page, "Añadir gasto", "Importe en euros", "400");
  await expect(page.getByText("Te has pasado 12,50 € del máximo")).toBeVisible();
  await expect(ring).toContainText("Gastos103 %");

  await page.reload();
  await page.getByText("Ver los 2 gastos").click();
  await expect(page.getByText("Cena")).toBeVisible();
  page.once("dialog", (dialog) => dialog.dismiss());
  await button(page, "Borrar el gasto de 400 €").click();
  await expect(page.getByText("Te has pasado 12,50 € del máximo")).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await button(page, "Borrar el gasto de 400 €").click();
  await expect(page.getByText("Te quedan 387,50 € de 400 €")).toBeVisible();
});

test("compara el ahorro con lo previsto desde el saldo inicial", async ({ page }) => {
  await enrolledDevice(page);
  await fill(page, "Poner saldo inicial", "Saldo el 1 de enero, en euros", "2.000");
  await expect(page.getByText("Este mes deberías llegar a 2.200 €")).toBeVisible();
  await fill(page, "Apuntar ahorro", "Total ahorrado, en euros", "2000");
  await expect(page.getByText("Te faltan 200 € para lo previsto")).toBeVisible();

  await button(page, "Corregir ahorro").click();
  await button(page, "Cambiar el saldo inicial (2.000 €)").click();
  await page.getByLabel("Saldo el 1 de enero, en euros").fill("1.800");
  await button(page, "Guardar").click();
  await expect(page.getByText("Justo lo previsto")).toBeVisible();

  await fill(page, "Apuntar aportación", "Aportado este mes, en euros", "250");
  await expect(page.getByText("250 € aportados en el año")).toBeVisible();
});

test("el peso solo se pide en fin de semana y se compara con el anterior", async ({ page }) => {
  await enrolledDevice(page);
  await expect(page.getByRole("heading", { name: "Peso" })).toHaveCount(0);
  const previous = page.getByRole("link", { name: "Semana anterior" });
  await previous.click();
  await expect(button(page, "lunes, 4 de enero")).toHaveAttribute("aria-pressed", "true");
  await previous.click();
  await button(page, "domingo, 3 de enero").click();
  await fill(page, "Apuntar peso", "Peso en kilos", "80,4");
  await expect(page.getByText("Tu primer registro")).toBeVisible();

  await page.getByRole("link", { name: "Semana siguiente" }).click();
  await button(page, "sábado, 9 de enero").click();
  await fill(page, "Apuntar peso", "Peso en kilos", "79.9");
  await expect(page.getByRole("heading", { name: "Peso: 79,9 kg" })).toBeVisible();
  await expect(page.getByText("0,5 kg menos que el anterior")).toBeVisible();
  // Es el mismo fin de semana.
  await button(page, "domingo, 10 de enero").click();
  await expect(page.getByRole("heading", { name: "Peso: 79,9 kg" })).toBeVisible();
});

test("si la cantidad no vale o no hay conexión, avisa y conserva lo escrito", async ({ page }) => {
  await enrolledDevice(page);
  await fill(page, "Añadir gasto", "Importe en euros", "doce");
  const alert = page.getByRole("alert").filter({ hasText: /./ });
  await expect(alert).toHaveText("Escribe una cantidad, por ejemplo 12,50.");
  await page.route("**/*", (route) =>
    route.request().method() === "POST" ? route.abort() : route.continue(),
  );
  await page.getByLabel("Importe en euros").fill("12");
  await button(page, "Guardar").click();
  await expect(alert).toContainText("No se ha guardado");
  await expect(page.getByLabel("Importe en euros")).toHaveValue("12");
});
