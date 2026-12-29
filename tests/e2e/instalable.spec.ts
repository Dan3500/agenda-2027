import { expect } from "@playwright/test";
import { enrolledDevice, newLink, test } from "./helpers";

test("se puede instalar en la pantalla de inicio sin haber entrado", async ({ page, request }) => {
  await newLink();
  await page.goto("/entrar");
  const manifestUrl = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifest = await (await request.get(manifestUrl!)).json();
  expect(manifest).toMatchObject({ short_name: "Agenda", start_url: "/", display: "standalone" });

  const appleIcon = await page.locator('link[rel="apple-touch-icon"]').getAttribute("href");
  const icons: string[] = manifest.icons.map((icon: { src: string }) => icon.src);
  for (const url of [appleIcon!, ...icons]) {
    const response = await request.get(url);
    expect(response.status(), url).toBe(200);
    expect(response.headers()["content-type"], url).toBe("image/png");
  }
  await expect(page.locator('meta[name="apple-mobile-web-app-status-bar-style"]')).toHaveAttribute(
    "content",
    "black-translucent",
  );
});

test("a pantalla completa, nada queda debajo de la hora ni de la barra de inicio", async ({ page }) => {
  await enrolledDevice(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 59, bottom: 34 } });
  const box = async (role: "heading" | "navigation", name: string) =>
    (await page.getByRole(role, { name, exact: true }).boundingBox())!;
  const height = await page.evaluate(() => window.innerHeight);
  expect((await box("heading", "Hoy")).y).toBeGreaterThan(59);
  const nav = await box("navigation", "Pantallas");
  expect(height - (nav.y + nav.height)).toBeGreaterThanOrEqual(20);
});
