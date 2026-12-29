import { expect, type Page } from "@playwright/test";
import {
  addAuthenticator,
  enrolledDevice,
  expectConnected,
  login,
  newLink,
  openSettings,
  test,
} from "./helpers";

async function createCode(page: Page) {
  await page.goto("/codigo");
  await page.getByRole("button", { name: /^Crear/ }).click();
  const code = await page.getByTestId("code").innerText();
  await expect(page.getByText("Ya tienes un código")).toHaveCount(0);
  return code;
}

async function recover(page: Page, code: string) {
  await page.goto("http://localhost:3100/recuperar");
  await page.getByLabel("Código de recuperación").fill(code);
  await page.getByRole("button", { name: "Crear una passkey nueva" }).click();
}

test("con el código se entra desde un dispositivo nuevo, una sola vez", async ({ page, browser }) => {
  await enrolledDevice(page);
  const code = await createCode(page);

  const replacement = await (await browser.newContext()).newPage();
  await addAuthenticator(replacement);
  await recover(replacement, code.toLowerCase().replaceAll("-", " "));
  await expectConnected(replacement);
  // Avisa de que ya no hay código, y la passkey nueva sirve para entrar.
  await expect(replacement.getByText("Crea tu código de recuperación")).toBeVisible();
  await openSettings(replacement);
  await replacement.getByRole("button", { name: "Cerrar sesión" }).click();
  await login(replacement);
  await expectConnected(replacement);

  // El dispositivo perdido se queda fuera.
  await page.goto("/");
  await expect(page).toHaveURL("/entrar");

  const third = await (await browser.newContext()).newPage();
  await addAuthenticator(third);
  await recover(third, code);
  await expect(third.getByText("no es correcto o ya se ha usado")).toBeVisible();
});

test("si falla Face ID al recuperar, el código no se gasta", async ({ page, browser }) => {
  await enrolledDevice(page);
  const code = await createCode(page);
  const other = await (await browser.newContext()).newPage();
  const { cdp, authenticatorId } = await addAuthenticator(other, { isUserVerified: false });
  await recover(other, code);
  await expect(other.getByText("Puedes intentarlo otra vez")).toBeVisible();
  await cdp.send("WebAuthn.setUserVerified", { authenticatorId, isUserVerified: true });
  await other.getByRole("button", { name: "Crear una passkey nueva" }).click();
  await expectConnected(other);
});

test("crear otro código anula el anterior", async ({ page, browser }) => {
  await enrolledDevice(page);
  const old = await createCode(page);
  expect(await createCode(page)).not.toBe(old);
  const other = await (await browser.newContext()).newPage();
  await addAuthenticator(other);
  await recover(other, old);
  await expect(other.getByText("no es correcto o ya se ha usado")).toBeVisible();
});

test("con sesión pero sin passkey no se obtiene un código", async ({ page }) => {
  const { cdp, authenticatorId } = await enrolledDevice(page);
  await cdp.send("WebAuthn.setUserVerified", { authenticatorId, isUserVerified: false });
  await page.goto("/codigo");
  await page.getByRole("button", { name: "Crear código" }).click();
  await expect(page.getByText("No se ha creado ningún código")).toBeVisible();
  await expect(page.getByTestId("code")).toHaveCount(0);
});

test("probar códigos tiene límite", async ({ page }) => {
  await newLink();
  await addAuthenticator(page);
  for (let i = 0; i < 10; i++) {
    await recover(page, "A".repeat(32));
    await expect(page.getByText("no es correcto o ya se ha usado")).toBeVisible();
  }
  await recover(page, "A".repeat(32));
  await expect(page.getByText("Demasiados intentos")).toBeVisible();
});
