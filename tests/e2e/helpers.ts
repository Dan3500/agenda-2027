import { expect, test as base, type CDPSession, type Page } from "@playwright/test";
import { createConnection } from "mysql2/promise";
import { loadInitialData } from "../../src/server/agenda/initial-data";
import { createEnrollment } from "../../src/server/auth/enrollment";
import { migratedDatabase } from "../db/test-db";

/** Cualquier test falla si la política de contenido bloquea algo de la propia app. */
export const test = base.extend<{ cspGuard: void }>({
  cspGuard: [
    async ({ page }, use) => {
      const blocked: string[] = [];
      page.on("console", (message) => {
        if (/Content Security Policy/i.test(message.text())) blocked.push(message.text());
      });
      await use();
      expect(blocked).toEqual([]);
    },
    { auto: true },
  ],
});

/** La hora del servidor de pruebas: ver reloj.mjs. */
const serverNow = () => new Date(Date.now() + Number(process.env.E2E_CLOCK_OFFSET));

/** Vacía la base de datos, carga los hábitos iniciales y devuelve un enlace de alta. */
export async function newLink() {
  const { pool, db } = await migratedDatabase(process.env.E2E_DATABASE_URL);
  const { token } = await createEnrollment(db, { name: "Daniel", now: serverNow() });
  await loadInitialData(db);
  await pool.end();
  return `/alta#${token}`;
}

export type Authenticator = { cdp: CDPSession; authenticatorId: string };

/** Simula Face ID o Touch ID. Con isUserVerified=false, la verificación falla. */
export async function addAuthenticator(
  page: Page,
  { isUserVerified = true } = {},
): Promise<Authenticator> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  const { authenticatorId } = await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified,
    },
  });
  return { cdp, authenticatorId };
}

/** Copia las passkeys de un dispositivo a otro, como hace el Llavero de iCloud. */
export async function syncPasskeys(from: Authenticator, to: Authenticator) {
  const { credentials } = await from.cdp.send("WebAuthn.getCredentials", {
    authenticatorId: from.authenticatorId,
  });
  for (const credential of credentials) {
    await to.cdp.send("WebAuthn.addCredential", {
      authenticatorId: to.authenticatorId,
      credential,
    });
  }
}

/** Retiene las peticiones al servidor, como con mala cobertura, hasta llamar a lo que devuelve. */
export async function holdActions(page: Page) {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/*", async (route) => {
    if (route.request().method() === "POST") await released;
    await route.continue();
  });
  return release;
}

export const register = (page: Page) =>
  page.getByRole("button", { name: "Crear passkey" }).click();
export const login = (page: Page) => page.getByRole("button", { name: "Entrar" }).click();

export async function expectConnected(page: Page) {
  await expect(page.getByRole("navigation", { name: "Pantallas" })).toBeVisible();
}

export const openSettings = (page: Page) => page.getByRole("link", { name: "Ajustes" }).click();

/** Da de alta un dispositivo nuevo y lo deja conectado. */
export async function enrolledDevice(page: Page) {
  const link = await newLink();
  const authenticator = await addAuthenticator(page);
  await page.goto(link);
  await register(page);
  await expectConnected(page);
  return authenticator;
}

/** Las passkeys de Apple no llevan contador: así se prueba sin esa protección añadida. */
export async function resetCounters() {
  const connection = await createConnection(process.env.E2E_DATABASE_URL!);
  await connection.query("UPDATE passkeys SET counter = 0");
  await connection.end();
}
