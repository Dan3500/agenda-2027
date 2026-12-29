import { expect, test } from "@playwright/test";
import { addAuthenticator, newLink, register } from "./helpers";

test("registra la passkey y deja el dispositivo conectado", async ({ page, context }) => {
  const link = await newLink();
  await addAuthenticator(page);
  await page.goto(link);
  await register(page);
  await expect(page.getByText("Este dispositivo está conectado.")).toBeVisible();

  const cookie = (await context.cookies()).find((c) => c.name === "__Host-agenda_session");
  expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax" });
  expect((cookie!.expires - Date.now() / 1000) / 86_400).toBeGreaterThan(399);

  await page.reload();
  await expect(page.getByText("Este dispositivo está conectado.")).toBeVisible();
});

test("el enlace no sirve dos veces", async ({ page, browser }) => {
  const link = await newLink();
  await addAuthenticator(page);
  await page.goto(link);
  await register(page);
  await expect(page.getByText("Este dispositivo está conectado.")).toBeVisible();

  const other = await (await browser.newContext()).newPage();
  await addAuthenticator(other);
  await other.goto(`http://localhost:3100${link}`);
  await register(other);
  await expect(other.getByRole("alert").first()).toContainText("ya se ha usado");
});

test("sin enlace válido no se puede registrar nada", async ({ page, context }) => {
  await newLink();
  await addAuthenticator(page);
  await page.goto("/alta");
  await register(page);
  await expect(page.getByRole("alert").first()).toContainText("no es válido");
  expect(await context.cookies()).toHaveLength(0);
});

test("si falla Face ID no se crea la sesión y se puede reintentar", async ({ page, context }) => {
  const link = await newLink();
  await addAuthenticator(page, { isUserVerified: false });
  await page.goto(link);
  await register(page);
  await expect(page.getByRole("alert").first()).toContainText("intentarlo otra vez", {
    timeout: 70_000,
  });
  expect(await context.cookies()).toHaveLength(0);
  await expect(page.getByRole("button", { name: "Crear passkey" })).toBeEnabled();
});
