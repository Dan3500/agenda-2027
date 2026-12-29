import { expect } from "@playwright/test";
import {
  addAuthenticator,
  enrolledDevice,
  expectConnected,
  holdActions,
  login,
  newLink,
  openSettings,
  resetCounters,
  syncPasskeys,
  test,
} from "./helpers";

const COOKIE = "__Host-agenda_session";
const alert = "[role=alert]:not(next-route-announcer *)";

test("sin sesión, la portada lleva a la pantalla de entrada", async ({ page }) => {
  await newLink();
  await page.goto("/");
  await expect(page).toHaveURL("/entrar");
  await expect(page.getByRole("navigation")).toHaveCount(0);
});

test("una cookie inventada no sirve", async ({ page, context }) => {
  await newLink();
  await context.addCookies([
    { name: COOKIE, value: "falsa", url: "https://localhost:3100", secure: true },
  ]);
  await page.goto("/");
  await expect(page).toHaveURL("/entrar");
});

test("salir y volver a entrar", async ({ page, context }) => {
  await enrolledDevice(page);
  const old = (await context.cookies()).find((c) => c.name === COOKIE)!;

  await openSettings(page);
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL("/entrar");
  expect((await context.cookies()).filter((c) => c.name === COOKIE)).toHaveLength(0);

  // La sesión cerrada tampoco vale si alguien guardó la cookie.
  await context.addCookies([old]);
  await page.goto("/");
  await expect(page).toHaveURL("/entrar");

  await login(page);
  await expectConnected(page);
  const cookie = (await context.cookies()).find((c) => c.name === COOKIE);
  expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax" });
  expect(cookie!.value).not.toBe(old.value);
});

test("con sesión, /entrar lleva a la portada", async ({ page }) => {
  await enrolledDevice(page);
  await page.goto("/entrar");
  await expect(page).toHaveURL("/");
});

test("entra en otro dispositivo con la passkey sincronizada", async ({ page, browser }) => {
  const mac = await enrolledDevice(page);
  const iphone = await (await browser.newContext()).newPage();
  await syncPasskeys(mac, await addAuthenticator(iphone));
  await iphone.goto("http://localhost:3100/entrar");
  await login(iphone);
  await expectConnected(iphone);

  // Salir en uno no afecta al otro.
  await openSettings(iphone);
  await iphone.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(iphone).toHaveURL(/entrar/);
  await page.reload();
  await expectConnected(page);
});

test("al salir, avisa mientras se cierra la sesión", async ({ page }) => {
  await enrolledDevice(page);
  const release = await holdActions(page);
  await openSettings(page);
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page.getByText("Cerrando…")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cerrando sesión" })).toBeDisabled();
  release();
  await expect(page).toHaveURL("/entrar");
});

test("una passkey que la agenda no conoce no entra", async ({ page, context }) => {
  await enrolledDevice(page);
  await context.clearCookies();
  await newLink(); // vacía la base de datos: la passkey del dispositivo ya no existe
  await page.goto("/entrar");
  await login(page);
  await expect(page.locator(alert)).toContainText("No se ha podido entrar con esa passkey");
  expect(await context.cookies()).toHaveLength(0);
});

test("tras 10 intentos hay que esperar", async ({ page, context }) => {
  await enrolledDevice(page);
  await context.clearCookies();
  await newLink();
  await page.goto("/entrar");
  for (let i = 0; i < 10; i++) {
    await login(page);
    await expect(page.locator(alert)).toContainText("No se ha podido entrar con esa passkey");
  }
  await login(page);
  await expect(page.locator(alert)).toContainText("Demasiados intentos");
});

test("repetir una entrada capturada no abre otra sesión", async ({ page, context }) => {
  await enrolledDevice(page);
  await openSettings(page);
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL("/entrar");

  const finish = page.waitForRequest((request) => !!request.postData()?.includes("signature"));
  await login(page);
  const captured = await finish;
  await expectConnected(page);

  await context.clearCookies();
  await resetCounters();
  const { "next-action": action, "content-type": type } = await captured.allHeaders();
  const replay = await context.request.post(captured.url(), {
    headers: { "next-action": action!, "content-type": type!, origin: "http://localhost:3100" },
    data: captured.postData()!,
  });
  expect(await replay.text()).toContain("No se ha podido entrar con esa passkey");
  expect(await context.cookies()).toHaveLength(0);
});
